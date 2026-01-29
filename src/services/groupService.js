import api from '@/lib/axios'

export const groupService = {
    /**
     * Group Management API Service
     * Fully integrated with Backend API
     */

    async getGroups() {
        const response = await api.get('groups')
        return response.data.groups || response.data || []
    },

    async getGroupDetails(groupId) {
        try {
            const response = await api.get(`groups/${groupId}`)
            return response.data.group || response.data
        } catch (e) {
            console.error(`Error in getGroupDetails for group ${groupId}:`, e)
            throw e
        }
    },

    async createGroup(data) {
        // 1. طباعة البيانات للتأكد من وصولها للملف (لأغراض التصحيح فقط)
        console.log('Service received:', data);

        // 2. التحقق من وجود مصفوفة الحجاج
        if (!data.pilgrim_ids || data.pilgrim_ids.length === 0) {
            throw new Error('يجب اختيار معتمر واحد على الأقل لإنشاء المجموعة');
        }

        // 3. تجهيز البيانات النهائية (Payload)
        // بما أننا قمنا بتحويل البيانات في handleAdd، هنا فقط نتأكد من إرسالها كما هي
        const payload = {
            name: data.name,
            trip_id: parseInt(data.trip_id, 10),
            // نستخدم البيانات القادمة مباشرة ونكتفي بالتأكد أنها أرقام
            pilgrim_ids: data.pilgrim_ids
        };

        // 4. إرسال الطلب
        try {
            const response = await api.post('groups', payload);
            return response.data;
        } catch (error) {
            // إذا فشل السيرفر (Laravel)، نعيد رسالة الخطأ القادمة منه
            if (error.response && error.response.data && error.response.data.message) {
                throw new Error(error.response.data.message);
            }
            throw error;
        }
    },

    async updateGroup(groupId, data) {
        // نغير name إلى group_code لأن الباك إند يطلبها بهذا الاسم
        const payload = {
            group_code: data.name,
            trip_id: parseInt(data.trip_id, 10),
            leader: data.leader,
            capacity: parseInt(data.capacity, 10),
            pilgrim_ids: (data.pilgrim_ids || []).map(id => parseInt(id, 10))
        }

        try {
            const response = await api.put(`groups/${groupId}`, payload)
            return response.data
        } catch (error) {
            console.error('Error updating group:', error.response?.data || error.message)
            throw error
        }
    },

    // التعديل الصحيح لعملية الإزالة (POST + Body)
    // التعديل الصحيح والنهائي في ملف groupService.js
    // التعديل الصحيح والنهائي في ملف groupService.js
    // src/services/groupService.js

    // groupService.js بعد إضافة رابط DELETE في الباك-إند
    async deleteGroup(groupId, userId = null) {
        if (!groupId) return;

        try {
            if (userId) {
                // حذف عضو (POST) - هذا الرابط موجود في صورتك ويعمل
                return await api.post(`groups/${groupId}/remove`, { user_id: userId });
            } else {
                // حذف مجموعة (DELETE) - سيعمل بعد إضافة السطر في api.php
                return await api.delete(`groups/${groupId}`);
            }
        } catch (error) {
            throw error;
        }
    },

    // بقية الدوال تبقى كما هي...

    async assignSupervisor(groupId, supervisorId) {
        const response = await api.post(`groups/${groupId}/supervisor`, {
            supervisor_id: supervisorId
        })
        return response.data
    },

    async removeSupervisor(groupId) {
        const response = await api.delete(`groups/${groupId}/supervisor`)
        return response.data
    },

    // Member Management
    async addMemberToGroup(groupId, userId) {
        const response = await api.post(`groups/${groupId}/members`, {
            user_id: userId
        })
        return response.data
    },

    async removeMemberFromGroup(groupId, pilgrimId) {
        const response = await api.delete(`groups/${groupId}/members/${pilgrimId}`)
        return response.data
    },

    async transferMember(sourceGroupId, targetGroupId, userId) {
        const response = await api.post(`groups/${sourceGroupId}/transfer`, {
            target_group_id: targetGroupId,
            user_id: userId
        })
        return response.data
    },

    // Notes Management
    async getPilgrimNotes(pilgrimId) {
        const response = await api.get(`pilgrims/${pilgrimId}/notes`)
        return response.data.notes || response.data || []
    },

    async addPilgrimNote(pilgrimId, content, authorName, type = 'GENERAL') {
        const response = await api.post(`pilgrims/${pilgrimId}/notes`, {
            content,
            type,
            author: authorName
        })
        return response.data
    },

    async recordAttendance(pilgrimId, tripId, status, note = null) {
        // POST /api/attendance/{pilgrim_id}
        // backend expects trip_id, status_type (ARRIVAL, DEPARTURE, ABSENT), and optional supervisor_note
        const payload = {
            trip_id: tripId,
            status_type: status,
        };
        if (note) payload.supervisor_note = note;

        const response = await api.post(`attendance/${pilgrimId}`, payload);
        return response.data;
    },

    // --- New RBAC Methods ---

    // Supervisor Specific
    // src/services/groupService.js

    async getMyPilgrims() {
        try {
            const response = await api.get('my-pilgrims');
            console.log("البيانات القادمة من السيرفر للمشرف:", response.data);

            // بناءً على الرد الذي أرسلته، البيانات موجودة داخل response.data.pilgrims
            const data = response.data.pilgrims || [];

            // نقوم بعمل تحويل بسيط (Mapping) لضمان استخدام المعرفات الصحيحة
            return data.map(p => {
                // المعرف الخاص بملف المعتمر (الذي يحتاجه الباك إند للتحضير)
                const realPilgrimId = p.pilgrim_id || p.id;

                return {
                    ...p,
                    id: p.user_id || realPilgrimId, // المعرف العام للعرض
                    pilgrim_id: realPilgrimId,      // المعرف الرسمي للتحضير
                    name: p.full_name || p.name,
                    groupId: p.group_id || (p.group?.id),
                    tripId: p.trip_id || (p.group?.trip_id),
                    // THE FIX: Prioritize status from latest_attendance object as per backend update
                    attendance_status: (p.latest_attendance?.status_type || p.status_type || p.attendance_status || 'PENDING').toUpperCase()
                };
            });
        } catch (error) {
            console.error("Error in getMyPilgrims:", error);
            return [];
        }
    },

    // Admin List View
    // تأكد أن الدالة السابقة تنتهي بفاصلة هنا ،

    async getGroupPilgrims(groupId) {
        if (!groupId) return [];
        try {
            const response = await api.get(`groups/${groupId}/pilgrims`);
            // استخراج البيانات بناءً على هيكلة الرد من الباك إند عندك
            return response.data?.pilgrims || response.data?.data || response.data || [];
        } catch (error) {
            console.error("Error fetching pilgrims:", error);
            throw error;
        }
    },
    // Admin Supervisor Management
    async unassignSupervisor(groupId) {
        // PUT /api/groups/{id}/unassign-supervisor
        const response = await api.put(`groups/${groupId}/unassign-supervisor`)
        return response.data
    },

    // Admin Member Removal (POST Variant)
    async removeMemberPost(groupId, uid) {
        // POST /api/groups/{id}/remove
        const response = await api.post(`groups/${groupId}/remove`, {
            user_id: uid
        })
        return response.data
    },

    // Global Pilgrim Directory (Admin)
    async getAllPilgrims() {
        try {
            const response = await api.get('pilgrims');
            // نستخدم الاختصارات لضمان الحصول على المصفوفة مهما كان شكل رد السيرفر
            return response.data?.pilgrims || response.data?.data || response.data || [];
        } catch (error) {
            console.error("Error in getAllPilgrims:", error);
            return [];
        }
    },
}
