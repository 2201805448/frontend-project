import { ref } from 'vue'

const tripEvaluations = ref([
    {
        id: 1,
        tripId: 101,
        tripName: 'رحلة المدينة المنورة - يناير',
        supervisorId: 2,
        supervisorName: 'أحمد المشرف',
        ratings: {
            overall: 5,
            transport: 4,
            supervisor: 5
        },
        comments: [
            { user: 'محمد فهد', rating: 5, comment: 'تنظيم رائع جداً والخدمات ممتازة.' },
            { user: 'سارة خالد', rating: 4, comment: 'الرحلة ممتعة ولكن الحافلة تأخرت قليلاً.' }
        ]
    },
    {
        id: 2,
        tripId: 102,
        tripName: 'عمرة مكة المكرمة - فبراير',
        supervisorId: 3,
        supervisorName: 'منصور علي',
        ratings: {
            overall: 4,
            transport: 5,
            supervisor: 4
        },
        comments: [
            { user: 'عبدالله ناصر', rating: 4, comment: 'السكن كان قريب جداً من الحرم، شكراً لكم.' }
        ]
    }
])

const hotelEvaluations = ref([
    {
        id: 1,
        hotelName: 'فندق أنوار المدينة',
        location: 'المدينة المنورة',
        averageRating: 4.7,
        reviews: [
            { user: 'إبراهيم حسن', rating: 5, comment: 'إطلالة مباشرة على الحرم النبوي.' },
            { user: 'ليلى أحمد', rating: 4, comment: 'الغرف واسعة ونظيفة.' }
        ]
    },
    {
        id: 2,
        hotelName: 'فندق أبراج مكة',
        location: 'مكة المكرمة',
        averageRating: 4.5,
        reviews: [
            { user: 'سعد العتيبي', rating: 5, comment: 'خدمة الغرف سريعة ومميزة.' }
        ]
    }
])

export const evaluationService = {
    async getTripEvaluations(supervisorId = null) {
        if (supervisorId) {
            return tripEvaluations.value.filter(e => e.supervisorId === supervisorId)
        }
        return tripEvaluations.value
    },

    async getHotelEvaluations() {
        return hotelEvaluations.value
    }
}
