<script setup>
import { onMounted, computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter, useRoute } from 'vue-router'
import { onMessageListener } from '@/services/firebase.js'
import { useToastStore } from '@/stores/toast'
import { 
  Button 
} from '@/components/ui/button'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar'
import {
  Separator
} from '@/components/ui/separator'
import {
  LayoutDashboard,
  Users,
  Package,
  Calendar,
  Settings,
  LogOut,
  Bell,
  Search,
  Menu,
  ChevronLeft,
  UserCircle,
  Gem,
  FileText,
  ClipboardList,
  Building2,
  Plane,
  Bus,
  Landmark,
  LifeBuoy,
  FileCheck,
  History,
  Milestone,
  LayoutGrid,
  FolderDown,
  MessageSquare,
  Megaphone,
  CreditCard,
  ClipboardCheck
} from 'lucide-vue-next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'


const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const toastStore = useToastStore()

onMounted(async () => {
    if (!authStore.user) {
        await authStore.fetchUser()
    }

    // Wrap in try-catch to prevent app crash if Firebase init fails
    try {
        onMessageListener().then(payload => {
            console.log('Foreground notification received:', payload);
            if (payload.notification) {
                const { title, body } = payload.notification;
                toastStore.addToast(`${title}: ${body}`, 'info');
            }
        }).catch(err => console.warn('Firebase notification listener warning:', err));
    } catch (e) {
        console.warn('Firebase init failed, notifications disabled:', e);
    }
})

const handleLogout = async () => {
  await authStore.logout()
  router.push('/login')
}

// Side menu items filtered by permission logic
const menuItems = [
  { name: 'لوحة التحكم', icon: LayoutDashboard, path: '/app', roles: ['ADMIN', 'SUPPORT'] },
  { name: 'إدارة المستخدمين', icon: Users, path: '/app/users', roles: ['ADMIN'] },
  { name: 'إنشاء الباقات', icon: Package, path: '/app/packages', roles: ['ADMIN'] },
  { name: 'إدارة الحجوزات', icon: ClipboardList, path: '/app/bookings', roles: ['ADMIN'] },
  { name: 'الرحلات والحجوزات', icon: Plane, path: '/app/trips', roles: ['ADMIN'] },
  
  // Admin Operations (Restricted from Supervisor)
  { name: 'إدارة المجموعات', icon: Users, path: '/app/groups', roles: ['ADMIN'] },
  { name: 'قائمة المعتمرين', icon: Users, path: '/app/pilgrims', roles: ['ADMIN'] },
  { name: 'التحضير اليدوي', icon: FileCheck, path: '/app/attendance', roles: ['ADMIN'] },
  
  // Management (Restricted from Supervisor)
  { name: 'إدارة النقل والمواصلات', icon: Bus, path: '/app/transportation', roles: ['ADMIN'] },
  { name: 'إدارة الفنادق والغرف', icon: Building2, path: '/app/hotels', roles: ['ADMIN'] },
  
  // Admin Specials
  { name: 'إدارة الأنشطة والمزارات', icon: Landmark, path: '/app/activities', roles: ['ADMIN'] },
  { name: 'إدارة الإعلانات', icon: Megaphone, path: '/app/announcements-mgmt', roles: ['ADMIN'] },
  { name: 'التقارير الإحصائية', icon: FileText, path: '/app/reports', roles: ['ADMIN', 'SUPPORT'] },
  { name: 'تقارير الرحلات', icon: FileText, path: '/app/trip-reports', roles: ['ADMIN', 'SUPPORT'] },

  // Supervisor - STICKY PRIMARY ACTION
  { name: 'متابعة الرحلة الحالية', icon: ClipboardCheck, path: '/app/trip-monitoring', roles: ['SUPERVISOR'] },
  
  // Common Utilities
  { name: 'المواعيد', icon: Calendar, path: '/app/schedule', roles: ['ADMIN', 'USER'] },
  { name: 'مركز الدعم', icon: LifeBuoy, path: '/app/support', roles: ['ADMIN', 'USER', 'SUPPORT', 'PILGRIM'] },
  
  // Pilgrim Specific
  { name: 'عرض الباقات', icon: Package, path: '/app/packages', roles: ['USER', 'PILGRIM'] },
  { name: 'حجوزاتي', icon: History, path: '/app/booking-history', roles: ['USER', 'PILGRIM'] },
  { name: 'الجدول الزمني', icon: Milestone, path: '/app/trip-itinerary', roles: ['USER', 'PILGRIM'] },
  { name: 'البطاقة الذكية', icon: CreditCard, path: '/app/pilgrim-card', roles: ['PILGRIM'] },
  { name: 'تفاصيل الإقامة', icon: Building2, path: '/app/housing-details', roles: ['USER', 'PILGRIM'] },

  { name: 'الإعدادات', icon: Settings, path: '/app/settings', roles: ['ADMIN'] },
]

const filteredMenu = computed(() => {
  // استخدام fallback للتحقق من الرتبة في حال لم يتم تحميل المستخدم بعد
  const userRole = (authStore.user?.role || localStorage.getItem('role'))?.toUpperCase()
  return menuItems.filter(item => 
    item.roles.includes(userRole)
  )
})

const isActive = (path) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

</script>

<template>
  <div class="min-h-screen bg-[#FDFCF5] flex flex-col font-sans selection:bg-[#E6D2B5] selection:text-[#3E2723]" dir="rtl">
    
    <!-- TOP NAVIGATION BAR (PREMIUM) -->
    <header class="sticky top-0 z-50 w-full border-b border-[#E6D2B5]/40 bg-white/60 backdrop-blur-2xl shadow-[0_4px_30px_rgba(0,0,0,0.03)]">
      <div class="flex h-20 items-center justify-between px-8">
        <!-- Brand & Mobile Toggle -->
        <div class="flex items-center gap-6">
          <Button variant="ghost" size="icon" class="lg:hidden text-[#3E2723] hover:bg-[#E6D2B5]/20 rounded-2xl">
            <Menu class="icon-nav" />
          </Button>

            <div class="hidden sm:block">
               <h1 class="text-2xl font-medium text-[#3E2723] tracking-tighter">نُـسُـك</h1>
               <p class="text-[9px] text-[#D4AF37] font-normal uppercase tracking-[0.3em] leading-tight">بوابة المعتمرين</p>
            </div>
        </div>

        <!-- Utility Icons & User Menu -->
        <div class="flex items-center gap-6">
          <div class="relative hidden lg:block group">
            <Search 
              class="absolute right-4 top-1/2 -translate-y-1/2 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors icon-input" 
            />
            <input 
              type="text" 
              placeholder="ابحث في رحلتك..." 
              class="h-12 w-80 rounded-2xl bg-[#E6D2B5]/15 border-none focus:bg-white focus:ring-4 focus:ring-[#D4AF37]/5 px-12 text-sm font-normal transition-all outline-none"
            />
          </div>
          
          <Button variant="ghost" size="icon" class="relative h-12 w-12 rounded-2xl text-[#3E2723] hover:bg-white border border-transparent hover:border-[#E6D2B5]/40 transition-all group">
            <Bell class="icon-nav" />
            <span class="absolute top-3 left-3 h-2.5 w-2.5 rounded-full bg-[#D4AF37] border-[3px] border-white group-hover:scale-125 transition-transform"></span>
          </Button>

          <Separator orientation="vertical" class="h-8 bg-[#E6D2B5]/40 mx-2" />
          
            <div v-if="authStore.user" class="text-right hidden md:block">
              <p class="text-sm font-medium text-[#3E2723] leading-none mb-1">{{ authStore.user.full_name }}</p>
              <div class="flex items-center gap-1 justify-end">
                  <Gem class="icon-sm text-[#D4AF37]" />
                  <p class="text-[9px] text-[#C3A988] font-normal uppercase tracking-widest">{{ authStore.roleLabel }}</p>
              </div>
            </div>
            <router-link to="/profile">
              <Avatar class="h-12 w-12 border-2 border-white ring-4 ring-[#E6D2B5]/10 cursor-pointer hover:scale-110 transition-all shadow-xl active:scale-95">
                <AvatarFallback class="bg-gradient-to-br from-[#E6D2B5] to-[#C3A988] text-[#3E2723] font-medium text-xl">
                  {{ authStore.user?.full_name?.charAt(0) || 'G' }}
                </AvatarFallback>
              </Avatar>
            </router-link>
          </div>
        </div>
    </header>

    <div class="flex flex-1 overflow-hidden relative">
      
      <!-- STABLE PREMIUM SIDEBAR (RIGHT SIDE) -->
      <aside class="hidden lg:flex w-72 flex-col border-l border-[#E6D2B5]/30 bg-white/40 backdrop-blur-xl z-40 transition-all">
        <div class="flex-1 py-10 space-y-3 px-6 overflow-y-auto custom-scroll">
          <router-link 
            v-for="item in filteredMenu" 
            :key="item.name" 
            :to="item.path"
          >
            <div :class="[
                'flex items-center gap-4 px-6 py-4 rounded-[1.5rem] text-[15px] font-medium transition-all group duration-500 cursor-pointer mb-2 active:scale-95',
                isActive(item.path) 
                    ? 'bg-[#3E2723] text-white shadow-[0_10px_25px_rgba(62,39,35,0.3)]' 
                    : 'text-[#8D6E63] hover:bg-[#E6D2B5]/20 hover:text-[#3E2723]'
            ]">
              <component 
                :is="item.icon" 
                :class="['transition-transform group-hover:scale-110 icon-nav', isActive(item.path) ? 'text-[#D4AF37]' : 'text-[#C3A988] group-hover:text-[#3E2723]']" 
              />
              {{ item.name }}
            </div>
          </router-link>
        </div>

        <div class="p-8 border-t border-[#E6D2B5]/20 bg-white/20">
          <AlertDialog>
            <AlertDialogTrigger as-child>
              <Button 
                variant="ghost" 
                class="w-full justify-start gap-4 h-14 rounded-2xl text-[#8D6E63] hover:bg-[#E6D2B5]/20 hover:text-[#3E2723] transition-all font-medium text-[15px] group active:scale-95 border border-transparent hover:border-[#E6D2B5]/40"
              >
                <div class="bg-white/50 p-2 rounded-xl shadow-sm group-hover:bg-[#3E2723] group-hover:text-[#D4AF37] transition-all flex items-center justify-center">
                  <LogOut class="icon-input" />
                </div>
                تسجيل الخروج
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent class="max-w-md">
              <AlertDialogHeader>
                <div class="mx-auto bg-[#D4AF37]/10 p-4 rounded-full mb-4 w-fit border border-[#D4AF37]/20 flex items-center justify-center">
                   <LogOut class="icon-lg text-[#D4AF37]" />
                </div>
                <AlertDialogTitle class="text-center">هل أنت متأكد من تسجيل الخروج؟</AlertDialogTitle>
                <AlertDialogDescription class="text-center mt-2 px-4">
                  سيتم إنهاء جلستك الحالية في نظام نُسك. يمكنك العودة في أي وقت لمتابعة رحلتك الإيمانية.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter class="sm:justify-center gap-4 mt-6">
                <AlertDialogCancel class="min-w-[120px]">تراجع</AlertDialogCancel>
                <AlertDialogAction @click="handleLogout" class="min-w-[120px] bg-[#3E2723] hover:bg-black text-[#E6D2B5]">خروج</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <p class="text-[9px] text-[#C3A988] mt-6 text-center font-medium uppercase tracking-[0.2em] opacity-60">بوابة نُسك v1.0.4</p>
        </div>
      </aside>

      <!-- MAIN CONTENT VIEW -->
      <main class="flex-1 overflow-y-auto bg-[#FDFCF5]/40 custom-scroll">
          <router-view v-slot="{ Component }">
            <transition name="page" mode="out-in">
              <div :key="route.path" class="w-full h-full">
                <component :is="Component" />
              </div>
            </transition>
          </router-view>
      </main>

    </div>
  </div>
</template>

<style scoped>

/* Luxury Page Transitions */
.page-enter-active,
.page-leave-active {
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.page-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.98);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-20px) scale(0.98);
}

.custom-scroll::-webkit-scrollbar {
  width: 6px;
}

.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scroll::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 12px;
}

.custom-scroll::-webkit-scrollbar-thumb:hover {
  background: #C3A988;
}
</style>
