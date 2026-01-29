import api from '@/lib/axios'
import { notificationService } from './notificationService'

export const supportService = {
    /**
     * Controller: SupportTicketController@store
     */
    async createTicket(ticketData) {
        try {
            const response = await api.post('/tickets', {
                subject: ticketData.subject,
                description: ticketData.description,
                category: ticketData.category || 'GENERAL'
            })
            const newTicket = response.data.data || response.data

            // FR90 Trace: Notify Support/Admin on new ticket
            await notificationService.sendTicketNotification(
                newTicket.id,
                'تذكرة جديدة #' + newTicket.id,
                `قام ${ticketData.userName} بفتح تذكرة جديدة بخصوص: ${ticketData.subject}`,
                'SUPPORT_STAFF',
                null
            )

            return newTicket
        } catch (err) {
            console.error('Create ticket failed:', err)
            throw err
        }
    },

    /**
     * Controller: SupportTicketController@index
     */
    async getTickets(userId, isAdmin = false) {
        try {
            const endpoint = isAdmin ? '/admin/tickets' : '/tickets'
            const response = await api.get(endpoint)
            return response.data.data || response.data || []
        } catch (err) {
            console.error('Fetch tickets failed:', err)
            return []
        }
    },

    /**
     * Controller: SupportTicketController@show
     */
    async getTicketById(id) {
        try {
            const response = await api.get(`/tickets/${id}`)
            return response.data.data || response.data
        } catch (err) {
            console.error('Fetch ticket failed:', err)
            return null
        }
    },

    /**
     * Controller: SupportTicketController@reply
     */
    async addReply(ticketId, replyData) {
        try {
            const response = await api.post(`/tickets/${ticketId}/replies`, {
                text: replyData.text,
                is_staff: replyData.isStaff
            })
            const newReply = response.data.data || response.data

            // FR90 Trace: New Reply Notification
            if (replyData.isStaff) {
                // Notify User
                await notificationService.sendTicketNotification(
                    ticketId,
                    'رد جديد على تذكرة #' + ticketId,
                    `قام فريق الدعم بالرد على تذكرتك: "${replyData.text.substring(0, 30)}..."`,
                    'PERSONAL',
                    replyData.recipientId // Ensure recipientId is passed
                )
            } else {
                // Notify Support
                await notificationService.sendTicketNotification(
                    ticketId,
                    'رد جديد من مستخدم - تذكرة #' + ticketId,
                    `قام ${replyData.senderName} بإضافة رد جديد على التذكرة #${ticketId}`,
                    'SUPPORT_STAFF',
                    null
                )
            }

            return newReply
        } catch (err) {
            console.error('Add reply failed:', err)
            throw err
        }
    },

    /**
     * Controller: SupportTicketController@updateStatus
     */
    async updateStatus(ticketId, status) {
        try {
            const response = await api.patch(`/tickets/${ticketId}/status`, { status })
            const ticket = response.data.data || response.data

            // FR90 Trace: Status Change Notification
            let statusLabel = status === 'RESOLVED' ? 'تم الحل' : (status === 'CLOSED' ? 'منتهية' : 'قيد المعالجة')
            await notificationService.sendTicketNotification(
                ticketId,
                'تحديث حالة التذكرة #' + ticketId,
                `تم تحديث حالة تذكرتك إلى: ${statusLabel}`,
                'PERSONAL',
                ticket.user_id
            )

            return ticket
        } catch (err) {
            console.error('Update status failed:', err)
            throw err
        }
    }
}
