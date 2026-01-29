import { useAuthStore } from '@/stores/auth'

/**
 * Service to manage Transportation Data with strict RBAC checks
 */
export const transportService = {

    /**
     * View Transport Data (FR67, FR68, Vehicles, Drivers)
     * Accessible by: ADMIN, SUPERVISOR, USER
     */
    async viewTransportData(collection, allData) {
        const authStore = useAuthStore()

        // Check if user is logged in
        if (!authStore.user) {
            throw new Error('غير مصرح: يجب تسجيل الدخول أولاً')
        }

        // Role-based filtering if needed (currently returns all for all roles, per requirements)
        return allData.value
    },

    /**
     * Add/Create Transport Data
     * Accessible by: ADMIN, SUPERVISOR
     */
    async addTransportData(collection, newItem, allData) {
        const authStore = useAuthStore()

        if (!authStore.isAdmin && !authStore.isSupervisor) {
            throw new Error('عذراً، ليس لديك الصلاحية لإضافة بيانات النقل')
        }

        const itemWithId = { ...newItem, id: Date.now() }
        allData.value.unshift(itemWithId)
        return itemWithId
    },

    /**
     * Update Transport Data
     * Accessible by: ADMIN, SUPERVISOR
     */
    async updateTransportData(collection, updatedItem, allData) {
        const authStore = useAuthStore()

        if (!authStore.isAdmin && !authStore.isSupervisor) {
            throw new Error('عذراً، ليس لديك الصلاحية لتعديل بيانات النقل')
        }

        const index = allData.value.findIndex(i => i.id === updatedItem.id)
        if (index !== -1) {
            allData.value[index] = { ...updatedItem }
            return allData.value[index]
        }
        throw new Error('السجل غير موجود')
    },

    /**
     * Delete Transport Data
     * Accessible by: ADMIN only
     */
    async deleteTransportData(collection, id, allData) {
        const authStore = useAuthStore()

        if (!authStore.isAdmin) {
            throw new Error('صلاحية مرفوضة: حذف البيانات مقتصر على مدير النظام فقط')
        }

        const initialLength = allData.value.length
        allData.value = allData.value.filter(i => i.id !== id)

        if (allData.value.length === initialLength) {
            throw new Error('فشل الحذف: السجل غير موجود')
        }

        return true
    },

    /**
     * Assign a Vehicle to a Trip
     * Accessible by: ADMIN only
     */
    async assignVehicleToTrip(tripId, vehicleId, tripsData, vehiclesData) {
        const authStore = useAuthStore()

        if (!authStore.isAdmin) {
            throw new Error('صلاحية مرفوضة: تعيين المركبات للرحلات مقتصر على مدير النظام فقط')
        }

        // 1. Find the trip
        const trip = tripsData.value.find(t => t.id === tripId)
        if (!trip) throw new Error('الرحلة غير موجودة')

        // 2. If a vehicle was already assigned, make it AVAILABLE again
        if (trip.vehicleId) {
            const prevVehicle = vehiclesData.value.find(v => v.id === trip.vehicleId)
            if (prevVehicle) prevVehicle.status = 'AVAILABLE'
        }

        // 3. Assign new vehicle
        trip.vehicleId = vehicleId

        // 4. Set NEW vehicle status to ASSIGNED
        if (vehicleId) {
            const vehicle = vehiclesData.value.find(v => v.id === vehicleId)
            if (vehicle) vehicle.status = 'ASSIGNED'
        }

        return true
    }
}
