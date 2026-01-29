import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useUsersStore = defineStore('users', {
    state: () => ({
        users: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchUsers() {
            this.isLoading = true
            try {
                const response = await api.get('/users')
                console.log('Full API Response:', response.data) // للتشخيص

                // Standardize the Mapping
                const rawData = response.data.data || response.data;
                const usersArray = Array.isArray(rawData) ? rawData : [];

                // توحيد البيانات لتطابق الـ Migration (Normalization)
                this.users = usersArray.map(u => ({
                    ...u,
                    id: u.user_id || u.id,
                    user_id: u.user_id || u.id,
                    full_name: u.full_name || u.name || 'مستخدم غير معروف',
                    account_status: (u.account_status || u.status || 'INACTIVE').toUpperCase(),
                    role: (u.role || 'PILGRIM').toUpperCase(),
                    phone_number: u.phone_number || u.phone || ''
                }))

                console.log('Successfully mapped users:', this.users.length)
                this.error = null
            } catch (err) {
                console.error('Fetch failed:', err)
                this.error = 'Failed to load users'
            } finally {
                this.isLoading = false
            }
        },

        async createUser(userData) {
            this.isLoading = true
            try {
                // نرسل account_status بالحروف الكبيرة كما يتوقع الـ ENUM في الباك إند
                const payload = {
                    ...userData,
                    account_status: (userData.account_status || 'ACTIVE').toUpperCase(),
                    role: (userData.role || 'PILGRIM').toUpperCase()
                }
                const response = await api.post('/users', payload)

                // تحديث القائمة فوراً بعد الإضافة
                await this.fetchUsers()
                return response.data
            } catch (err) {
                console.error('Create error:', err.response?.data || err)
                this.error = err.response?.data?.message || 'Failed to create user'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateStatus(userId, status) {
            const upperStatus = status.toUpperCase() // ACTIVE or INACTIVE
            try {
                // المحاولة الأولى: PATCH للعنوان المخصص
                await api.patch(`/users/${userId}/status`, {
                    account_status: upperStatus
                })

                await this.fetchUsers()
                return true
            } catch (err) {
                console.error('PATCH failed, trying PUT...', err)
                // المحاولة الثانية: PUT لتحديث المستخدم بالكامل
                try {
                    const user = this.users.find(u => (u.user_id || u.id) === userId)
                    if (user) {
                        await api.put(`/users/${userId}`, {
                            ...user,
                            account_status: upperStatus
                        })
                        await this.fetchUsers()
                        return true
                    }
                } catch (fallbackErr) {
                    console.error('All status updates failed:', fallbackErr)
                    throw fallbackErr
                }
            }
        },

        async updateUser(userId, userData) {
            try {
                const hasFiles = userData.passport_img || userData.visa_img;

                if (hasFiles) {
                    const formData = new FormData();
                    Object.keys(userData).forEach(key => {
                        if (userData[key] !== null && userData[key] !== undefined) {
                            formData.append(key, userData[key]);
                        }
                    });

                    // Laravel PUT workaround
                    formData.append('_method', 'PUT');

                    const response = await api.post(`/users/${userId}`, formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    await this.fetchUsers();
                    return response.data;
                } else {
                    const payload = {
                        ...userData,
                        account_status: (userData.account_status || userData.status || 'ACTIVE').toUpperCase(),
                        role: (userData.role || 'PILGRIM').toUpperCase()
                    }
                    const response = await api.put(`/users/${userId}`, payload)
                    await this.fetchUsers()
                    return response.data
                }
            } catch (err) {
                console.error('Update error:', err)
                throw err
            }
        }
    }
})