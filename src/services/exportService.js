import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import * as XLSX from 'xlsx'

export const exportService = {
    /**
     * Perfect Arabic PDF Export
     * FIXED: Explicitly injecting data into the DOM and waiting for layout calculation.
     */
    async exportToPDF(title, headers, data, filenameBase = 'Nusuk_Report') {
        // DEBUG: Ensure data exists before proceeding
        console.log('PDF EXPORT DATA CHECK:', { title, headers, rowsCount: data.length });
        if (!data || data.length === 0) {
            console.error('PDF EXPORT FAILED: Data array is empty.');
            throw new Error('Data array is empty');
        }

        const timestamp = new Date().toLocaleDateString('ar-SA').replace(/\//g, '-')
        const finalFilename = `${filenameBase}_${timestamp}.pdf`

        // 1. Create a visible but off-screen container for rendering
        const container = document.createElement('div')
        container.id = 'pdf-render-engine'
        container.style.position = 'fixed'
        container.style.left = '-10000px'
        container.style.top = '0'
        container.style.width = '800px'
        container.style.zIndex = '-9999'
        container.style.backgroundColor = '#ffffff'
        container.style.visibility = 'visible'
        container.style.display = 'block'
        container.dir = 'rtl'

        // 2. Map data to HTML rows explicitly
        const tableHeaders = headers.map(h => `
            <th style="background-color: #3E2723; color: #E6D2B5; padding: 14px; text-align: right; font-weight: bold; border: 2px solid #3E2723; font-family: sans-serif;">${h}</th>
        `).join('')

        const tableRows = data.map((row, index) => {
            console.log(`Processing Row ${index}:`, row); // Debug each row
            return `
                <tr style="border-bottom: 2px solid #F1F5F9;">
                    ${row.map(cell => `<td style="padding: 12px; text-align: right; color: #3E2723; font-size: 14px; font-family: sans-serif; border: 1px solid #E6D2B5;">${cell}</td>`).join('')}
                </tr>
            `;
        }).join('')

        container.innerHTML = `
            <div style="padding: 60px; background-color: #ffffff; min-height: 1000px;">
                <div style="text-align: center; margin-bottom: 40px; border-bottom: 4px solid #E6D2B5; padding-bottom: 30px;">
                    <div style="font-size: 36px; font-weight: 900; color: #3E2723; margin-bottom: 15px;">NUSUK PLATFORM - نُسُك</div>
                    <div style="font-size: 22px; font-weight: bold; color: #8D6E63;">${title}</div>
                </div>
                
                <table style="width: 100%; border-collapse: collapse; background-color: #ffffff;">
                    <thead>
                        <tr>${tableHeaders}</tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
                
                <div style="margin-top: 80px; text-align: center; border-top: 2px solid #E6D2B5; padding-top: 40px;">
                    <div style="color: #8D6E63; font-size: 14px; font-weight: bold;">NUSUK 2026 - نظام إدارة المعتمرين والرحلات</div>
                    <div style="color: #D4AF37; font-size: 12px; margin-top: 8px;">تاريخ التصدير والاستخراج: ${new Date().toLocaleString('ar-SA')}</div>
                </div>
            </div>
        `

        document.body.appendChild(container)

        try {
            // 3. AGGRESSIVE WAIT: Ensure DOM has painted and computed all dimensions
            await new Promise(resolve => setTimeout(resolve, 500))

            // 4. Force a layout reflow check
            const height = container.offsetHeight;
            console.log('Container Height for Render:', height);

            // 5. High-Res Snapshot
            const dataUrl = await toPng(container, {
                pixelRatio: 2,
                backgroundColor: '#ffffff',
                cacheBust: true,
                skipFonts: false
            })

            // 6. Generate PDF with jsPDF
            const pdf = new jsPDF({
                orientation: 'p',
                unit: 'mm',
                format: 'a4'
            })

            const imgProps = pdf.getImageProperties(dataUrl)
            const pdfWidth = pdf.internal.pageSize.getWidth()
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width

            pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight)
            pdf.save(finalFilename)

            return true
        } catch (error) {
            console.error('CRITICAL PDF DATA ERROR:', error)
            throw error
        } finally {
            // Cleanup safely
            if (document.getElementById('pdf-render-engine')) {
                document.body.removeChild(container)
            }
        }
    },

    exportToExcel(data, filenameBase = 'Nusuk_Report') {
        try {
            const timestamp = new Date().toLocaleDateString('ar-SA').replace(/\//g, '-')
            const finalFilename = `${filenameBase}_${timestamp}.xlsx`
            const worksheet = XLSX.utils.json_to_sheet(data)
            const workbook = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Report')
            XLSX.writeFile(workbook, finalFilename)
            return true
        } catch (error) {
            console.error('Excel Export Error:', error)
            return false
        }
    }
}
