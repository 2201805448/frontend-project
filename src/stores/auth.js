import { defineStore } from 'pinia'
import api from '@/lib/axios'
import { getFcmToken } from '@/services/firebase.js'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: null,
        token: localStorage.getItem('token'),
    }),

    getters: {
        // التحقق من وجود جلسة دخول حقيقية
        isAuthenticated: (state) => !!state.token,

        // فحص الأدوار الأربعة (Actors) - نحولها لحروف كبيرة لضمان المطابقة
        isAdmin: (state) => (state.user?.role || localStorage.getItem('role'))?.toUpperCase() === 'ADMIN',
        isSupervisor: (state) => (state.user?.role || localStorage.getItem('role'))?.toUpperCase() === 'SUPERVISOR',
        isPilgrim: (state) => {
            const r = (state.user?.role || localStorage.getItem('role'))?.toUpperCase();
            return r === 'PILGRIM' || r === 'USER';
        },
        isSupport: (state) => (state.user?.role || localStorage.getItem('role'))?.toUpperCase() === 'SUPPORT',

        // التحقق مما إذا كان المستخدم ضيفاً (زائراً)
        isGuest: (state) => {
            const r = (state.user?.role || localStorage.getItem('role'))?.toUpperCase();
            return r === 'GUEST' || (!state.token && r !== 'GUEST');
        },

        // المسميات التي تظهر في شريط التنقل (Navbar) بخط Somar
        roleLabel: (state) => {
            const role = (state.user?.role || localStorage.getItem('role'))?.toUpperCase();

            // إذا كان مسجلاً (عنده توكن) والرتبة غير معروفة، نعتبره معتمراً افتراضياً
            if (state.token && (!role || role === 'USER')) return 'معتمر';

            const labels = {
                'ADMIN': 'مدير النظام',
                'SUPERVISOR': 'مشرف الرحلة',
                'PILGRIM': 'معتمر',
                'SUPPORT': 'الدعم الفني',
                'GUEST': 'زائر'
            };
            return labels[role] || (state.token ? 'معتمر' : 'زائر');
        }
    },

    actions: {
        // --- ميزة المتابعة كزائر (بدون تسجيل) ---
        continueAsGuest() {
            this.setToken(null);
            this.user = { role: 'GUEST', name: 'زائر' };
            localStorage.setItem('role', 'GUEST');
        },

        async register(userData) {
            const response = await api.post('/register', userData)
            this.setToken(response.data.token)
            this.user = response.data.user
            // تخزين الرتبة فور التسجيل لضمان تحديث الواجهة
            if (this.user?.role) {
                localStorage.setItem('role', this.user.role)
            }
            return response.data
        },

        async login(credentials) {
            try {
                const fcmToken = await getFcmToken();
                console.log('FCM Token for Login:', fcmToken);

                const payload = {
                    ...credentials,
                    fcm_token: fcmToken
                };

                const response = await api.post('/login', payload)
                this.setToken(response.data.token)
                this.user = response.data.user
                if (this.user?.role) {
                    localStorage.setItem('role', this.user.role)
                }
                return response.data
            } catch (e) {
                console.error('Login error:', e);
                throw e;
            }
        },

        async logout() {
            try {
                // نطلب تسجيل الخروج من الباك إند فقط إذا كان هناك توكن
                if (this.token) {
                    await api.post('/logout');
                }
            } catch (e) {
                console.error('Logout error:', e);
            } finally {
                // مسح كافة البيانات من المتصفح والـ Store
                this.setToken(null);
                this.user = null;
                localStorage.removeItem('role');
            }
        },

        async fetchUser() {
            if (!this.token) return;
            try {
                const response = await api.get('/user');
                console.log('📥 authStore.fetchUser raw response:', response.data);

                // Handle different response structures:
                // 1. response.data.user (Standard Auth response)
                // 2. response.data.data (Laravel Resource / API Resource)
                // 3. response.data (Direct object)
                let receivedUser = null;

                if (response.data && response.data.user) {
                    receivedUser = response.data.user;
                } else if (response.data && response.data.data) {
                    receivedUser = response.data.data;
                } else {
                    receivedUser = response.data;
                }

                this.user = receivedUser;

                console.log('✅ User data stored in auth store:', this.user);
                console.log('✅ Unified fields loaded status:', {
                    passport_name: this.user?.passport_name,
                    passport_number: this.user?.passport_number,
                    nationality: this.user?.nationality,
                    gender: this.user?.gender,
                    date_of_birth: this.user?.date_of_birth,
                    emergency_call: this.user?.emergency_call,
                    notes: this.user?.notes,
                    id: this.user?.id || this.user?.user_id
                });

                if (this.user?.role) {
                    localStorage.setItem('role', this.user.role);
                }
            } catch (e) {
                console.error('❌ fetchUser failed:', e);
                if (e.response && e.response.status === 401) {
                    this.logout(); // Token expired or invalid
                }
            }
        },

        /**
         * تحديث الملف الشخصي ومعالجة الحقول الموحدة
         */
        async updateProfile(profileData) {
            console.log('📤 authStore.updateProfile started');

            // 1. معالجة البيانات وتحويل الجندر لـ Uppercase (آمن لسطر 148)
            const sanitizedData = {
                ...profileData,
                // نتحقق أن القيمة نصية وموجودة قبل تحويلها لتجنب الـ Crash
                gender: (profileData.gender && typeof profileData.gender === 'string')
                    ? profileData.gender.toUpperCase()
                    : profileData.gender
            };

            console.log('📤 Sanitized Data ready:', sanitizedData);

            // 2. التحقق من وجود ملفات (صور جواز أو تأشيرة)
            const hasFiles = sanitizedData.passport_img instanceof File || sanitizedData.visa_img instanceof File;

            try {
                if (hasFiles) {
                    // --- حالة وجود صور: نستخدم FormData ---
                    const formData = new FormData();
                    Object.keys(sanitizedData).forEach(key => {
                        if (sanitizedData[key] !== null && sanitizedData[key] !== undefined) {
                            formData.append(key, sanitizedData[key]);
                        }
                    });

                    // إضافة _method لضمان توافق PUT مع FormData في لارافيل
                    formData.append('_method', 'PUT');

                    const response = await api.post('/user/profile', formData, {
                        headers: {
                            'Content-Type': 'multipart/form-data'
                        }
                    });

                    this.user = response.data.user || response.data;
                    return response.data;

                } else {
                    // --- حالة بيانات نصية فقط: نستخدم JSON (سطر 145 المطور) ---
                    const response = await api.put('/user/profile', sanitizedData);

                    this.user = response.data.user || response.data;
                    return response.data;
                }
            } catch (error) {
                // ============================================
                // معالجة الأخطاء بشكل تفصيلي لتسهيل التتبع
                // ============================================
                console.error('❌ ============================================');
                console.error('❌ Profile Update Failed');
                console.error('❌ ============================================');
                console.error('❌ Error Object:', error);
                console.error('❌ HTTP Status:', error.response?.status);
                console.error('❌ Status Text:', error.response?.statusText);
                console.error('❌ Error Message:', error.response?.data?.message || error.message);

                // طباعة أخطاء التحقق من الصحة (Validation Errors)
                if (error.response?.data?.errors) {
                    console.error('❌ ============================================');
                    console.error('❌ VALIDATION ERRORS (Backend)');
                    console.error('❌ ============================================');
                    console.error('❌ All Validation Errors:', error.response.data.errors);

                    // طباعة كل حقل على حدة لسهولة القراءة
                    Object.keys(error.response.data.errors).forEach(field => {
                        console.error(`❌ Field [${field}]:`, error.response.data.errors[field]);
                    });

                    // تنبيهات خاصة للحقول الموحدة المهمة (Unified Fields)
                    const unifiedFields = ['gender', 'passport_name', 'passport_number', 'nationality', 'date_of_birth'];
                    const hasUnifiedError = unifiedFields.some(field => error.response.data.errors[field]);

                    if (hasUnifiedError) {
                        console.error('❌ ⚠️ UNIFIED FIELDS VALIDATION ERROR DETECTED');
                    }

                    if (error.response.data.errors.gender) {
                        console.error('❌ ⚠️ GENDER VALIDATION ERROR:', error.response.data.errors.gender);
                        console.error('❌ ⚠️ Gender value sent was:', sanitizedData.gender);
                        console.error('❌ ⚠️ Expected: MALE or FEMALE (uppercase)');
                    }

                    if (error.response.data.errors.passport_name) {
                        console.error('❌ ⚠️ PASSPORT_NAME VALIDATION ERROR:', error.response.data.errors.passport_name);
                        console.error('❌ ⚠️ Passport name sent was:', sanitizedData.passport_name);
                    }

                    if (error.response.data.errors.passport_number) {
                        console.error('❌ ⚠️ PASSPORT_NUMBER VALIDATION ERROR:', error.response.data.errors.passport_number);
                    }

                    if (error.response.data.errors.nationality) {
                        console.error('❌ ⚠️ NATIONALITY VALIDATION ERROR:', error.response.data.errors.nationality);
                    }

                    if (error.response.data.errors.date_of_birth) {
                        console.error('❌ ⚠️ DATE_OF_BIRTH VALIDATION ERROR:', error.response.data.errors.date_of_birth);
                    }
                }

                // طباعة البيانات المرسلة للمقارنة
                console.error('❌ ============================================');
                console.error('❌ Data Sent to Backend:');
                console.error('❌ ============================================');
                console.error('❌ Sanitized Data:', sanitizedData);
                console.error('❌ Gender specifically:', sanitizedData.gender);
                console.error('❌ Gender type:', typeof sanitizedData.gender);
                console.error('❌ ============================================');

                throw error;
            }
        },
        /**
         * دالة تخزين التوكن في المتصفح
         */
        setToken(token) {
            this.token = token
            if (token) {
                localStorage.setItem('token', token)
            } else {
                localStorage.removeItem('token')
            }
        },

        async saveFcmToken(fcmToken) {
            try {
                await api.post('/user/fcm-token', { fcm_token: fcmToken });
                console.log('✅ FCM Token synced with backend');
            } catch (error) {
                console.error('❌ Failed to sync FCM Token:', error);
            }
        }
    },
})