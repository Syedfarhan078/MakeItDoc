import io
import os
import tempfile
from pathlib import Path

import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.text.paragraph import Paragraph
from docx.table import Table
from docx.enum.text import WD_ALIGN_PARAGRAPH
from django.test import TestCase, Client
from django.urls import reverse
from django.core.files.uploadedfile import SimpleUploadedFile
import pymupdf

from toolnest.views import (
    _parse_border_element,
    _get_cell_shading,
    _get_cell_borders,
    _get_table_column_widths,
    _render_paragraph_to_html,
    docx_to_pdf_fallback,
)


class InHouseDocumentConversionTests(TestCase):
    def setUp(self):
        self.client = Client()

    def _create_rich_docx(self):
        doc = docx.Document()
        doc.add_heading("Quarterly Financial Report", level=1)
        p_intro = doc.add_paragraph("Summary of operations and revenue for Q1:")
        p_intro.alignment = WD_ALIGN_PARAGRAPH.LEFT

        # Create table with 3 rows and 3 cols
        table = doc.add_table(rows=3, cols=3)
        table.style = 'Table Grid'

        headers = ["Department", "Activity", "Expenditure"]
        for i, h in enumerate(headers):
            cell = table.rows[0].cells[i]
            cell.text = h
            # Teal background for header
            tcPr = cell._tc.get_or_add_tcPr()
            shd = OxmlElement('w:shd')
            shd.set(qn('w:val'), 'clear')
            shd.set(qn('w:fill'), '0F766E')
            tcPr.append(shd)

        # Row 1
        table.rows[1].cells[0].text = "Engineering"
        table.rows[1].cells[1].text = "Infrastructure upgrades & testing"
        p_num = table.rows[1].cells[2].paragraphs[0]
        p_num.text = "$45,000.00"
        p_num.alignment = WD_ALIGN_PARAGRAPH.RIGHT

        # Row 2 with custom borders
        table.rows[2].cells[0].text = "Marketing"
        table.rows[2].cells[1].text = "Product launch campaign"
        p_num2 = table.rows[2].cells[2].paragraphs[0]
        p_num2.text = "$12,500.00"
        p_num2.alignment = WD_ALIGN_PARAGRAPH.RIGHT

        c_border = table.rows[2].cells[2]
        tcPr2 = c_border._tc.get_or_add_tcPr()
        tcBorders = OxmlElement('w:tcBorders')
        top = OxmlElement('w:top')
        top.set(qn('w:val'), 'double')
        top.set(qn('w:sz'), '12')
        top.set(qn('w:color'), '0F766E')
        tcBorders.append(top)
        tcPr2.append(tcBorders)

        # Set column widths in grid
        tblGrid = table._tbl.tblGrid
        if tblGrid is not None:
            for w_val in ("2500", "4500", "3000"):
                gc = OxmlElement('w:gridCol')
                gc.set(qn('w:w'), w_val)
                tblGrid.append(gc)

        buf = io.BytesIO()
        doc.save(buf)
        return buf.getvalue()

    def test_document_order_iteration(self):
        doc = docx.Document()
        doc.add_paragraph("Paragraph 1")
        tbl = doc.add_table(rows=1, cols=1)
        tbl.rows[0].cells[0].text = "Table 1 Cell"
        doc.add_paragraph("Paragraph 2")

        elements = []
        for child in doc.element.body:
            tag_name = child.tag.split("}")[-1] if "}" in child.tag else child.tag
            if tag_name == 'p':
                p = Paragraph(child, doc)
                elements.append(('p', p.text.strip()))
            elif tag_name == 'tbl':
                t = Table(child, doc)
                elements.append(('tbl', t.rows[0].cells[0].text.strip()))

        expected = [
            ('p', 'Paragraph 1'),
            ('tbl', 'Table 1 Cell'),
            ('p', 'Paragraph 2')
        ]
        self.assertEqual(elements, expected)

    def test_openxml_helpers(self):
        # Shading
        doc = docx.Document()
        tbl = doc.add_table(rows=1, cols=1)
        cell = tbl.rows[0].cells[0]
        self.assertIsNone(_get_cell_shading(cell))

        shd = OxmlElement('w:shd')
        shd.set(qn('w:val'), 'clear')
        shd.set(qn('w:fill'), '3B82F6')
        cell._tc.get_or_add_tcPr().append(shd)
        self.assertEqual(_get_cell_shading(cell), '#3B82F6')

        # Borders
        top_el = OxmlElement('w:top')
        top_el.set(qn('w:val'), 'dashed')
        top_el.set(qn('w:sz'), '8')
        top_el.set(qn('w:color'), '2563EB')
        css = _parse_border_element(top_el)
        self.assertIn("dashed", css)
        self.assertIn("#2563EB", css)

        # Nil border
        nil_el = OxmlElement('w:bottom')
        nil_el.set(qn('w:val'), 'none')
        self.assertEqual(_parse_border_element(nil_el), 'none')

    def test_in_house_docx_to_pdf_with_rich_table(self):
        docx_data = self._create_rich_docx()
        with tempfile.TemporaryDirectory() as td:
            in_path = Path(td) / "input.docx"
            out_path = Path(td) / "output.pdf"
            in_path.write_bytes(docx_data)

            docx_to_pdf_fallback(in_path, out_path)

            self.assertTrue(out_path.exists())
            self.assertGreater(out_path.stat().st_size, 500)

            # Verify generated PDF contains table text
            with pymupdf.open(str(out_path)) as pdf:
                self.assertGreaterEqual(len(pdf), 1)
                text = pdf[0].get_text()
                self.assertIn("Quarterly Financial Report", text)
                self.assertIn("Engineering", text)
                self.assertIn("$45,000.00", text)

    def test_word_to_pdf_view_end_to_end(self):
        docx_data = self._create_rich_docx()
        uploaded = SimpleUploadedFile(
            "report.docx",
            docx_data,
            content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )
        response = self.client.post(reverse("word_to_pdf"), {"document": uploaded})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        pdf_bytes = b"".join(response.streaming_content) if response.streaming else response.content
        self.assertTrue(pdf_bytes.startswith(b"%PDF-"))
        with pymupdf.open(stream=pdf_bytes, filetype="pdf") as pdf:
            self.assertGreaterEqual(len(pdf), 1)
            text = pdf[0].get_text()
            self.assertIn("Quarterly Financial Report", text)
            self.assertIn("Expenditure", text)
