import api from '@/lib/axios'

export const tripDocumentService = {
    async getDocumentsForTrip(tripId) {
        const response = await api.get(`/trips/${tripId}/documents`)
        return response.data
    },

    async downloadDocument(docId) {
        const response = await api.get(`/documents/${docId}/download`, {
            responseType: 'blob'
        })
        return response.data
    }
}
