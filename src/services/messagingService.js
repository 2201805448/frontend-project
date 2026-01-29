import api from '@/lib/axios'

export const messagingService = {
    /**
     * Get authorized recipients based on role and relationships
     */
    async getRecipients() {
        const response = await api.get('/messages/recipients')
        return response.data
    },

    /**
     * Send a message
     */
    async sendMessage(recipientId, content) {
        const response = await api.post('/messages', {
            recipient_id: recipientId,
            content: content
        })
        return response.data
    },

    /**
     * Get conversation history
     */
    async getConversation(otherUserId) {
        const response = await api.get(`/messages/conversation/${otherUserId}`)
        return response.data
    },

    /**
     * Get recent chats for a user
     */
    async getRecentChats() {
        const response = await api.get('/messages/recent')
        return response.data
    }
}
