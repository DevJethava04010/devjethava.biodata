import { useRef, useState } from "react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

/** Renders the ref'd element to a multi-page PDF and saves it as `filename`. */
export function usePdfDownload(filename: string) {
    const contentRef = useRef<HTMLDivElement>(null);
    const [downloading, setDownloading] = useState(false);

    const download = async () => {
        if (!contentRef.current) return;
        setDownloading(true);
        try {
            const canvas = await html2canvas(contentRef.current, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#FAF8F5",
            });
            const imgData = canvas.toDataURL("image/jpeg", 0.95);
            const pdf = new jsPDF("p", "mm", "a4");
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            let position = 0;
            const pageHeight = pdf.internal.pageSize.getHeight();

            pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, pdfHeight);
            let remainingHeight = pdfHeight - pageHeight;
            while (remainingHeight > 0) {
                position -= pageHeight;
                pdf.addPage();
                pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, pdfHeight);
                remainingHeight -= pageHeight;
            }
            pdf.save(filename);
        } catch (error) {
            console.error("PDF generation failed:", error);
        } finally {
            setDownloading(false);
        }
    };

    return { contentRef, downloading, download };
}
