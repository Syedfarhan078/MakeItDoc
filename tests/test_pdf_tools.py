import io
import docx
import pymupdf
from django.test import TestCase, Client
from django.urls import reverse
from django.core.files.uploadedfile import SimpleUploadedFile


class PDFToolsIntegrationTests(TestCase):
    def setUp(self):
        self.client = Client()

    def _create_sample_pdf(self, page_count=2, text="Test PDF Page Content"):
        doc = pymupdf.open()
        for i in range(page_count):
            page = doc.new_page(width=595, height=842)
            page.insert_textbox(pymupdf.Rect(50, 50, 500, 200), f"{text} #{i+1}", fontsize=14)
        pdf_bytes = doc.tobytes()
        doc.close()
        return pdf_bytes

    def _create_sample_docx(self, heading="Test Heading", paragraph="This is test paragraph content."):
        d = docx.Document()
        d.add_heading(heading, level=1)
        d.add_paragraph(paragraph)
        buf = io.BytesIO()
        d.save(buf)
        return buf.getvalue()

    def test_word_to_pdf_pure_python_fallback(self):
        docx_data = self._create_sample_docx("Hello Pure Python", "Testing Word to PDF conversion.")
        uploaded = SimpleUploadedFile("sample_notes.docx", docx_data, content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document")
        response = self.client.post(reverse("word_to_pdf"), {"document": uploaded})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        self.assertIn("sample_notes-MakeitDoc.pdf", response["Content-Disposition"])
        # Verify the returned PDF is valid
        pdf_content = b"".join(response.streaming_content) if response.streaming else response.content
        self.assertTrue(pdf_content.startswith(b"%PDF-"))
        doc = pymupdf.open(stream=pdf_content, filetype="pdf")
        self.assertGreaterEqual(len(doc), 1)
        doc.close()

    def test_pdf_to_word_conversion(self):
        pdf_data = self._create_sample_pdf(page_count=1, text="PDF to Word Test Document")
        uploaded = SimpleUploadedFile("report.pdf", pdf_data, content_type="application/pdf")
        response = self.client.post(reverse("pdf_to_word"), {"document": uploaded})
        self.assertEqual(response.status_code, 200)
        self.assertIn("report-MakeitDoc.docx", response["Content-Disposition"])
        docx_content = b"".join(response.streaming_content) if response.streaming else response.content
        self.assertGreater(len(docx_content), 100)

    def test_merge_pdf_view(self):
        pdf1 = self._create_sample_pdf(page_count=2, text="First Doc")
        pdf2 = self._create_sample_pdf(page_count=1, text="Second Doc")
        file1 = SimpleUploadedFile("part1.pdf", pdf1, content_type="application/pdf")
        file2 = SimpleUploadedFile("part2.pdf", pdf2, content_type="application/pdf")
        response = self.client.post(reverse("merge_pdf"), {"documents": [file1, file2]})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        self.assertIn("part1-merged-MakeitDoc.pdf", response["Content-Disposition"])
        merged_bytes = b"".join(response.streaming_content) if response.streaming else response.content
        doc = pymupdf.open(stream=merged_bytes, filetype="pdf")
        self.assertEqual(len(doc), 3)
        doc.close()

    def test_split_pdf_custom_range(self):
        pdf_data = self._create_sample_pdf(page_count=5, text="Page")
        uploaded = SimpleUploadedFile("five_pages.pdf", pdf_data, content_type="application/pdf")
        response = self.client.post(reverse("split_pdf"), {
            "document": uploaded,
            "split_mode": "custom",
            "page_range": "2-4"
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn("five_pages-pages-2-4-MakeitDoc.pdf", response["Content-Disposition"])
        split_bytes = b"".join(response.streaming_content) if response.streaming else response.content
        doc = pymupdf.open(stream=split_bytes, filetype="pdf")
        self.assertEqual(len(doc), 3)
        doc.close()

    def test_rotate_pdf(self):
        pdf_data = self._create_sample_pdf(page_count=1, text="Rotate Me")
        uploaded = SimpleUploadedFile("doc.pdf", pdf_data, content_type="application/pdf")
        response = self.client.post(reverse("rotate_pdf"), {
            "document": uploaded,
            "rotation": "90"
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn("doc-rotated-MakeitDoc.pdf", response["Content-Disposition"])
        rotated_bytes = b"".join(response.streaming_content) if response.streaming else response.content
        doc = pymupdf.open(stream=rotated_bytes, filetype="pdf")
        self.assertEqual(doc[0].rotation, 90)
        doc.close()

    def test_compress_pdf(self):
        pdf_data = self._create_sample_pdf(page_count=2, text="Compress Me")
        uploaded = SimpleUploadedFile("compress_target.pdf", pdf_data, content_type="application/pdf")
        response = self.client.post(reverse("compress_pdf"), {
            "document": uploaded,
            "compression_level": "medium"
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn("compress_target-compressed-MakeitDoc.pdf", response["Content-Disposition"])

    def test_protect_pdf(self):
        pdf_data = self._create_sample_pdf(page_count=1, text="Secret Document")
        uploaded = SimpleUploadedFile("confidential.pdf", pdf_data, content_type="application/pdf")
        response = self.client.post(reverse("protect_pdf"), {
            "document": uploaded,
            "password": "SecurePassword123!",
            "confirm_password": "SecurePassword123!"
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn("confidential-protected-MakeitDoc.pdf", response["Content-Disposition"])
        protected_bytes = b"".join(response.streaming_content) if response.streaming else response.content
        doc = pymupdf.open(stream=protected_bytes, filetype="pdf")
        self.assertTrue(doc.is_encrypted)
        self.assertTrue(doc.authenticate("SecurePassword123!"))
        doc.close()

    def test_csrf_failure_view(self):
        from toolnest.views import csrf_failure
        req = self.client.get("/").wsgi_request
        resp = csrf_failure(req, reason="CSRF cookie not set.")
        self.assertEqual(resp.status_code, 403)
        self.assertContains(resp, "Security Token Expired", status_code=403)
        self.assertContains(resp, "Refresh Page", status_code=403)
