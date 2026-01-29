import { ref } from 'vue'

// Mock Document Data
const pilgrimsDocuments = ref([
    {
        id: 101,
        name: 'سليمان فهد',
        passportNumber: 'P123456',
        tripId: 1,
        documents: [
            { id: 'd1', type: 'Passport', label: 'جواز السفر', url: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?auto=format&fit=crop&q=80&w=800', status: 'PENDING', rejectionReason: '' },
            { id: 'd2', type: 'ID Card', label: 'الهوية الوطنية', url: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80&w=800', status: 'PENDING', rejectionReason: '' }
        ]
    },
    {
        id: 102,
        name: 'عبدالله خالد',
        passportNumber: 'P654321',
        tripId: 1,
        documents: [
            { id: 'd3', type: 'Passport', label: 'جواز السفر', url: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?auto=format&fit=crop&q=80&w=800', status: 'APPROVED', rejectionReason: '' }
        ]
    },
    {
        id: 201,
        name: 'ليلى محمد',
        passportNumber: 'P112233',
        tripId: 1,
        documents: [
            { id: 'd4', type: 'Passport', label: 'جواز السفر', url: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?auto=format&fit=crop&q=80&w=800', status: 'REJECTED', rejectionReason: 'الصورة غير واضحة' }
        ]
    }
])

export const documentReviewService = {
    async getPilgrimsForReview(user) {
        // Simulating API call with permission logic
        if (user.role === 'ADMIN') {
            return [...pilgrimsDocuments.value]
        } else if (user.role === 'SUPERVISOR') {
            // Supervisor only sees pilgrims from their assigned trips (trip 1 in mock)
            return pilgrimsDocuments.value.filter(p => p.tripId === 1)
        }
        return []
    },

    async updateDocumentStatus(pilgrimId, documentId, status, rejectionReason = '') {
        const pilgrim = pilgrimsDocuments.value.find(p => p.id === pilgrimId)
        if (pilgrim) {
            const doc = pilgrim.documents.find(d => d.id === documentId)
            if (doc) {
                doc.status = status
                doc.rejectionReason = rejectionReason
                return true
            }
        }
        throw new Error('Document not found')
    }
}
