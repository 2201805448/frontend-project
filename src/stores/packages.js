import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const usePackagesStore = defineStore('packages', {
    state: () => ({
        packages: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchPackages() {
            this.isLoading = true;
            try {
                // إضافة timestamp لمنع الكاش وضمان جلب أحدث البيانات من الباك إند
                const response = await api.get('/packages?t=' + Date.now(), {
                    headers: {
                        'Accept': 'application/json',
                        'Cache-Control': 'no-cache'
                    }
                });

                // استخراج البيانات والتأكد من أنها مصفوفة
                const rawData = response.data.data || response.data;
                const packagesArray = Array.isArray(rawData) ? rawData : [];

                // عملية الـ Mapping لتوحيد مسميات الفرونت مع الباك إند
                this.packages = packagesArray.map(p => ({
                    ...p,
                    // استخدام package_id كمعرف أساسي لعمليات التعديل والحذف
                    id: p.package_id,
                    trip_id: p.trip_id,
                    package_name: p.package_name || '',
                    price: p.price || 0,
                    duration_days: p.duration_days || '',
                    description: p.description || '',

                    // استقبال الخدمات كمصفوفة جاهزة (بفضل الـ Casts في Laravel)
                    services: Array.isArray(p.services) ? p.services : (p.services ? p.services.split('،') : []),

                    // استخدام boolean القادم من الباك مباشرة
                    is_active: !!p.is_active,

                    // سياسة الإلغاء
                    cancel_policy: p.cancel_policy || '',

                    // بيانات الربط بالفنادق
                    accommodation_id: p.accommodation_id,
                    room_type: p.room_type,

                    // تفاصيل الفندق (تأتي من علاقة with('accommodation') في الباك)
                    hotel_details: p.accommodation || null
                }));

                this.error = null;
            } catch (err) {
                console.error('Fetch packages failed:', err);
                this.error = err.response?.data?.message || 'فشل في تحميل الباقات';
            } finally {
                this.isLoading = false;
            }
        },
        async addPackage(newPackage) {
            this.isLoading = true;

            // الموازنة بين مسميات الواجهة (Frontend) ومسميات الباك إند (Backend)
            const payload = {
                package_name: newPackage.package_name,
                price: Number(newPackage.price),
                duration_days: newPackage.duration_days,
                description: newPackage.description,
                // تحويل المخرجات إلى مصفوفة للباك إند
                services: typeof newPackage.services === 'string'
                    ? newPackage.services.split('،').map(f => f.trim()).filter(f => f)
                    : newPackage.services,
                is_active: !!newPackage.is_active,
                cancel_policy: newPackage.cancel_policy,
                accommodation_id: newPackage.accommodation_id,
                room_type: newPackage.room_type
            };

            try {
                const response = await api.post('/packages', payload);
                if (response.status === 201 || response.status === 200) {
                    await this.fetchPackages(); // تحديث القائمة فور النجاح
                }
                return response.data;
            } catch (err) {
                this.error = err.response?.data?.message || err.response?.data?.errors || 'فشلت عملية إضافة الباقة';
                throw err;
            } finally {
                this.isLoading = false;
            }
        },

        async updatePackage(id, updatedData) {
            this.isLoading = true;
            const payload = {
                package_name: updatedData.package_name,
                price: Number(updatedData.price),
                duration_days: updatedData.duration_days,
                description: updatedData.description,
                services: typeof updatedData.services === 'string'
                    ? updatedData.services.split('،').map(f => f.trim()).filter(f => f)
                    : updatedData.services,
                is_active: !!updatedData.is_active,
                cancel_policy: updatedData.cancel_policy,
                accommodation_id: updatedData.accommodation_id,
                room_type: updatedData.room_type
            };

            try {
                const response = await api.put(`/packages/${id}`, payload);
                if (response.status === 200) {
                    await this.fetchPackages();
                }
                return response.data;
            } catch (err) {
                this.error = err.response?.data?.message || err.response?.data?.errors || 'فشلت عملية تحديث الباقة';
                throw err;
            } finally {
                this.isLoading = false;
            }
        },
        async deletePackage(id) {
            this.isLoading = true
            try {
                const response = await api.delete(`/packages/${id}`)
                if (response.status === 200 || response.status === 204) {
                    // Sync with DB: force fresh load
                    await this.fetchPackages()
                }
                return response.data
            } catch (err) {
                console.error('Delete package failed:', err)
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})
