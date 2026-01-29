import { ref } from 'vue'

// Mock Feedback Data
const feedbacks = ref([
    {
        id: 1,
        tripId: 1,
        pilgrimName: 'محمد السليمان',
        content: 'الحافلة رقم 4 تأخرت عن موعدها الصباحي بـ 20 دقيقة، يرجى التنبيه على السائق بضرورة الالتزام.',
        category: 'TRANSPORT', // TRANSPORT, ACCOMMODATION, GENERAL
        status: 'NEW', // NEW, IN_PROGRESS, RESOLVED
        submittedAt: '2026-01-06T09:30:00Z'
    },
    {
        id: 2,
        tripId: 1,
        pilgrimName: 'سارة العتيبي',
        content: 'الفندق في مكة رائع جداً، ولكن التكييف في الغرفة 1205 يحتاج إلى صيانة دورية.',
        category: 'ACCOMMODATION',
        status: 'IN_PROGRESS',
        submittedAt: '2026-01-05T14:15:00Z'
    },
    {
        id: 3,
        tripId: 1,
        pilgrimName: 'خالد العنزي',
        content: 'نشكر المشرف على سعة صدره وتنظيمه المميز لمراسم الاستقبال في المطار.',
        category: 'GENERAL',
        status: 'RESOLVED',
        submittedAt: '2026-01-04T22:00:00Z'
    },
    {
        id: 4,
        tripId: 2,
        pilgrimName: 'فهد المطيري',
        content: 'يرجى توفير وجبات طعام تتناسب مع كبار السن ومرضى السكري في البرنامج القادم.',
        category: 'GENERAL',
        status: 'NEW',
        submittedAt: '2026-01-06T11:45:00Z'
    }
])

export const feedbackService = {
    async getFeedbacks(user) {
        // Return all for Admin, filter for Supervisor
        if (user.role === 'ADMIN') {
            return [...feedbacks.value]
        } else if (user.role === 'SUPERVISOR') {
            // In a real app, we would match supervisorId to tripId
            // For mock, returning feedbacks for tripId 1
            return feedbacks.value.filter(f => f.tripId === 1)
        }
        return []
    },

    async updateFeedbackStatus(feedbackId, newStatus) {
        const index = feedbacks.value.findIndex(f => f.id === feedbackId)
        if (index !== -1) {
            feedbacks.value[index].status = newStatus
            return true
        }
        return false
    }
}
