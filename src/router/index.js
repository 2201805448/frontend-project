import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import MainLayout from '@/layouts/MainLayout.vue'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/login',
            name: 'login',
            component: () => import('../views/Login.vue'),
            meta: { guest: true }
        },
        {
            path: '/register',
            name: 'register',
            component: () => import('../views/Register.vue'),
            meta: { guest: true }
        },
        {
            path: '/forgot-password',
            name: 'forgot-password',
            component: () => import('../views/ForgotPassword.vue'),
            meta: { guest: true }
        },
        {
            path: '/',
            name: 'landing',
            component: () => import('../views/LandingPage.vue'),
            meta: { guest: false }
        },
        {
            path: '/landing',
            redirect: { name: 'landing' }
        },
        // Redirects from bare paths to /app/* paths for consistency
        {
            path: '/packages',
            redirect: '/app/packages'
        },
        {
            path: '/bookings',
            redirect: '/app/bookings'
        },
        {
            path: '/hotels',
            redirect: '/app/hotels'
        },
        {
            path: '/trips',
            redirect: '/app/trips'
        },
        {
            path: '/transportation',
            redirect: '/app/transportation'
        },
        {
            path: '/activities',
            redirect: '/app/activities'
        },
        {
            path: '/groups',
            redirect: '/app/groups'
        },
        {
            path: '/housing',
            redirect: '/app/housing'
        },
        {
            path: '/pilgrims',
            redirect: '/app/pilgrims'
        },
        {
            path: '/users',
            redirect: '/app/users'
        },
        {
            path: '/attendance',
            redirect: '/app/attendance'
        },
        {
            path: '/announcements-mgmt',
            redirect: '/app/announcements-mgmt'
        },
        {
            path: '/reports',
            redirect: '/app/reports'
        },
        {
            path: '/trip-reports',
            redirect: '/app/trip-reports'
        },
        {
            path: '/operations',
            redirect: '/app/operations'
        },
        {
            path: '/schedule',
            redirect: '/app/schedule'
        },
        {
            path: '/support',
            redirect: '/app/support'
        },
        {
            path: '/settings',
            redirect: '/app/settings'
        },
        {
            path: '/profile',
            redirect: '/app/profile'
        },
        {
            path: '/profile-edit',
            redirect: '/app/profile-edit'
        },
        {
            path: '/messages',
            redirect: '/app/messages'
        },
        {
            path: '/notifications',
            redirect: '/app/notifications'
        },
        // Main /app route with all management and operational routes
        {
            path: '/app',
            component: MainLayout,
            meta: { requiresAuth: true },
            children: [
                {
                    path: 'admin',
                    meta: { requiresAdmin: true },
                    children: [
                        {
                            path: '', // Matches /admin and /admin/
                            redirect: { name: 'admin-dashboard' }
                        },
                        {
                            path: 'dashboard',
                            name: 'admin-dashboard',
                            component: () => import('../views/Dashboard.vue'),
                        }
                    ]
                },
                {
                    path: 'home',
                    name: 'dashboard',
                    alias: '', // Alias empty path to home so /app still works
                    component: () => import('../views/Dashboard.vue'),
                },
                {
                    path: 'profile',
                    name: 'profile',
                    component: () => import('../views/Profile.vue'),
                },
                {
                    path: 'profile-edit',
                    name: 'profile-edit',
                    component: () => import('../views/Profile.vue'),
                    meta: { editMode: true }
                },
                {
                    path: 'users',
                    name: 'user-management',
                    component: () => import('../views/UserManagement.vue'),
                    meta: { requiresAdmin: true }
                },
                {
                    path: 'users/add',
                    name: 'add-user',
                    component: () => import('../views/AddUser.vue'),
                    meta: { requiresAdmin: true }
                },
                {
                    path: 'reports',
                    name: 'reports',
                    component: () => import('../views/Reports.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'operations',
                    name: 'operations',
                    component: () => import('../views/Operations.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'packages',
                    name: 'packages',
                    component: () => import('../views/PackageManagement.vue'),
                    meta: { requiresAuth: false } // Publicly accessible
                },
                {
                    path: 'bookings',
                    name: 'bookings',
                    component: () => import('../views/BookingManagement.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'hotels',
                    name: 'hotels',
                    component: () => import('../views/HotelManagement.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'trips',
                    name: 'trips',
                    component: () => import('../views/TripManagement.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'transportation',
                    name: 'transportation',
                    component: () => import('../views/TransportationManagement.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'activities',
                    name: 'activities',
                    component: () => import('../views/ActivityManagement.vue'),
                    meta: { requiresAdmin: true }
                },
                {
                    path: 'trip-monitoring',
                    name: 'trip-monitoring',
                    component: () => import('../views/TripMonitoring.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'trip-reports',
                    name: 'trip-reports',
                    component: () => import('../views/TripStatusReports.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'schedule',
                    name: 'schedule',
                    component: () => import('../views/Dashboard.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'settings',
                    name: 'settings',
                    component: () => import('../views/Dashboard.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'groups',
                    name: 'groups',
                    component: () => import('../views/GroupManagement.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'housing',
                    name: 'housing',
                    component: () => import('../views/HousingManagement.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'messages',
                    name: 'messages',
                    component: () => import('../views/Messages.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'notifications',
                    name: 'notifications',
                    component: () => import('../views/NotificationCenter.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'support',
                    name: 'support',
                    component: () => import('../views/SupportCenter.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'pilgrim-documents',
                    name: 'pilgrim-documents',
                    component: () => import('../views/PilgrimDocumentReview.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'my-pilgrims', // New Strict Supervisor Route
                    name: 'my-pilgrims',
                    component: () => import('../views/SupervisorPilgrimList.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'supervisor-pilgrims', // Legacy alias
                    name: 'supervisor-pilgrims',
                    component: () => import('../views/SupervisorPilgrimList.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'supervisor-feedback',
                    name: 'supervisor-feedback',
                    component: () => import('../views/SupervisorFeedback.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'booking-history',
                    name: 'booking-history',
                    component: () => import('../views/PilgrimHistory.vue'),
                    meta: {
                        requiresAuth: true,
                        role: 'PILGRIM' // نحدد أن هذه الصفحة خاصة بالمعتمر فقط
                    }
                },
                {
                    path: 'pilgrim-card',
                    name: 'pilgrim-card',
                    alias: 'card', // Added alias for /card
                    component: () => import('../views/PilgrimCard.vue'),
                    meta: {
                        requiresAuth: true,
                        role: 'PILGRIM'
                    }
                },
                {
                    path: 'trip-itinerary',
                    name: 'trip-itinerary',
                    component: () => import('../views/TripItinerary.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'housing-details',
                    name: 'housing-details',
                    component: () => import('../views/PilgrimAccommodation.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'personal-assignment',
                    name: 'personal-assignment',
                    component: () => import('../views/PersonalAssignment.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'trip-documents',
                    name: 'trip-documents',
                    component: () => import('../views/TripDocuments.vue'),
                    meta: { requiresAuth: true }
                },
                {
                    path: 'announcements-mgmt',
                    name: 'announcements-mgmt',
                    component: () => import('../views/AnnouncementManagement.vue'),
                    meta: { requiresAdmin: true }
                },
                {
                    path: 'housing-monitoring',
                    name: 'housing-monitoring',
                    component: () => import('../views/HousingMonitoring.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'housing-monitoring/:tripId',
                    name: 'housing-monitoring-trip',
                    component: () => import('../views/HousingMonitoring.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'attendance',
                    name: 'attendance',
                    component: () => import('../views/Attendance.vue'),
                    meta: { requiresSupervisor: true }
                },
                {
                    path: 'pilgrims',
                    name: 'pilgrims',
                    component: () => import('../views/SupervisorPilgrimList.vue'),
                    meta: { requiresAuth: true }
                }
            ]
        }
    ]
})

router.beforeEach(async (to, from, next) => {
    const authStore = useAuthStore()

    // 1. Initial Load: If token exists but user doesn't, fetch user
    if (authStore.token && !authStore.user) {
        try {
            await authStore.fetchUser()
        } catch (e) {
            console.error('[Router] Auth check failed:', e)
        }
    }

    const isAuthenticated = authStore.isAuthenticated
    const isAdmin = authStore.isAdmin
    const isSupervisor = authStore.isSupervisor

    // 2. Authentication Guards
    if (to.meta.requiresAuth && !isAuthenticated) {
        return next({ name: 'login' })
    }

    // 3. Admin-Specific Protection (requiresAdmin AND /admin path prefix protection)
    const isAdminAuthenticated = isAdmin || localStorage.getItem('role')?.toUpperCase() === 'ADMIN'

    if ((to.meta.requiresAdmin || to.path.startsWith('/admin')) && !isAdminAuthenticated) {
        console.warn('[Router] Access denied to admin route:', to.path)
        return next({ name: 'dashboard' }) // Redirect non-admins to home
    }

    // 4. Supervisor Protection (Including Support for Reports/Logs)
    if (to.meta.requiresSupervisor && !isAdmin && !isSupervisor && !authStore.isSupport) {
        return next({ name: 'dashboard' })
    }



    // 5. Guest-Only Routes (e.g., Login/Register)
    if (to.meta.guest && isAuthenticated) {
        // Smart redirection for logged-in users visiting guest pages
        if (isAdmin) {
            return next({ name: 'admin-dashboard' })
        }
        return next({ name: 'dashboard' })
    }

    next()
})

export default router
