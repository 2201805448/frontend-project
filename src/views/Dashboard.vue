<script setup>
import { onMounted, ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { 
  Button 
} from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Shield,
  UserCircle,
  Gem,
  Award,
  ChevronLeft,
  CalendarDays,
  UserPlus,
  Info as InfoIcon,
  CheckCircle,
  QrCode,
  FileText,
  Bell,
  Send,
  Plane,
  Clock,
  Inbox,
  Plus,
  Edit,
  Trash2,
  Megaphone,
  ExternalLink,
  Star,
  X,
  Sparkles,
  BookOpen,
  Heart,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Wind,
  MessageCircle,
  MessageSquare,
  Settings2
} from 'lucide-vue-next'

import HousingManagement from '@/views/HousingManagement.vue'
import { activityService } from '@/services/activityService'
import { notificationService } from '@/services/notificationService'
import { adService } from '@/services/adService'
import { religiousService } from '@/services/religiousService'
import { tripChatService } from '@/services/tripChatService'
import { getImageUrl } from '@/lib/utils'



const authStore = useAuthStore()
const router = useRouter()
const activities = ref([])
const unreadNotificationsCount = ref(0)
const latestNotifications = ref([])

// Ad View State
const ads = ref([])
const selectedAd = ref(null)
const isAdDetailModalOpen = ref(false)

const loadAds = async () => {
    ads.value = await adService.getAds()
}

const openAdDetail = (ad) => {
    selectedAd.value = ad
    isAdDetailModalOpen.value = true
}

// Rituals & Religious State
const religiousGuides = ref([])
const prayerTimes = ref(null)
const selectedGuide = ref(null)
const isGuideDetailModalOpen = ref(false)
const isGuideManagementModalOpen = ref(false)
const isDeleteGuideConfirmOpen = ref(false)
const isEditingGuide = ref(false)
const guideForm = ref({ title: '', category: 'RITUAL', content: '', order: 1 })

const loadReligiousData = async () => {
    try {
        const [guidesData, timesData] = await Promise.all([
            religiousService.getGuides(),
            religiousService.getPrayerTimes(authStore.user?.current_city || 'MAKKAH')
        ])
        religiousGuides.value = guidesData
        prayerTimes.value = timesData
    } catch (e) {
        console.error("Religious data load failed", e)
    }
}

const openGuideDetail = (guide) => {
    selectedGuide.value = guide
    isGuideDetailModalOpen.value = true
}

const openCreateGuide = () => {
    guideForm.value = { title: '', category: 'RITUAL', content: '', order: religiousGuides.value.length + 1 }
    isEditingGuide.value = false
    isGuideManagementModalOpen.value = true
}

const openEditGuide = (guide) => {
    guideForm.value = { ...guide }
    isEditingGuide.value = true
    isGuideManagementModalOpen.value = true
}

const openDeleteGuide = (guide) => {
    selectedGuide.value = guide
    isDeleteGuideConfirmOpen.value = true
}

const saveGuide = async () => {
    try {
        if (isEditingGuide.value) {
            await religiousService.updateGuide(guideForm.value.id, guideForm.value)
        } else {
            await religiousService.createGuide(guideForm.value)
        }
        await loadReligiousData()
        isGuideManagementModalOpen.value = false
    } catch (e) {
        console.error(e)
    }
}

const confirmDeleteGuide = async () => {
    try {
        await religiousService.deleteGuide(selectedGuide.value.id)
        await loadReligiousData()
        isDeleteGuideConfirmOpen.value = false
    } catch (e) {
        console.error(e)
    }
}

// Trip Coordination Shortcut
const activeTrip = ref(null)
const isTripChatOpen = ref(false)
const tripMessages = ref([])
const newMessageContent = ref('')

const loadActiveTrip = async () => {
    // This would typically come from a tripService, but we'll mock it here
    // In a real app, we'd fetch the trip assigned to this supervisor
    if (authStore.isSupervisor) {
        activeTrip.value = {
            id: 1,
            flight_number: 'SV881',
            airline: 'الخطوط السعودية',
            supervisorId: authStore.user?.id || 101
        }
    }
}

const openTripChat = async () => {
    if (!activeTrip.value) return
    tripMessages.value = await tripChatService.getMessages(activeTrip.value.id)
    isTripChatOpen.value = true
}

const sendTripMessage = async () => {
    if (!newMessageContent.value.trim()) return
    const message = await tripChatService.sendMessage(activeTrip.value.id, {
        senderId: authStore.user?.id || 'TEST',
        senderName: authStore.user?.full_name || 'Admin',
        text: newMessageContent.value,
        role: authStore.user?.role
    })
    tripMessages.value.push(message)
    newMessageContent.value = ''
}

const loadNotifications = async () => {
    latestNotifications.value = await notificationService.getUserNotifications(authStore.user)
    latestNotifications.value = latestNotifications.value.slice(0, 5) // Showing only top 5
}

const loadUnreadCount = async () => {
    unreadNotificationsCount.value = await notificationService.getUnreadCount(authStore.user)
}

const loadActivities = async () => {
    if (authStore.isSupervisor) {
        activities.value = await activityService.getActivities()
    }
}

onMounted(async () => {
    try {
        if (!authStore.isGuest && !authStore.user) {
            await authStore.fetchUser()
        }
    } catch (e) {
        console.error("User fetch failed", e)
    }

    // Load other data even if fetchUser fails or user is already present
    try {
        await Promise.allSettled([
            loadActivities(),
            loadUnreadCount(),
            loadNotifications(),
            loadAds(),
            loadReligiousData(),
            loadActiveTrip()
        ])
    } catch (e) {
        console.error("Data load failed", e)
    }
})

// Watch for location changes to update prayer times
watch(() => authStore.user?.current_city, (newCity) => {
    if (newCity) loadReligiousData()
})

watch(() => authStore.user, async () => {
    await loadActivities()
})

const handleStatusUpdate = async (activityId, newStatus) => {
    try {
        await activityService.updateStatus(activityId, newStatus)
        activities.value = await activityService.getActivities()
    } catch (e) {
        console.error(e)
    }
}

// Activity Status Helpers
const getStatusBadge = (status) => {
    switch(status) {
        case 'IN_PROGRESS': return { label: 'جاري التنفيذ', class: 'bg-green-100 text-green-700' }
        case 'COMPLETED': return { label: 'مكتمل', class: 'bg-gray-100 text-gray-500' }
        default: return { label: 'في الانتظار', class: 'bg-orange-100 text-orange-700' }
    }
}

// Notification State
const isSendingNotification = ref(false)
const notificationTitle = ref('')
const notificationMessage = ref('')
const selectedRecipientType = ref('trip') // 'trip' or 'group'
const selectedRecipientId = ref(null)
const supervisorTrips = ref([])
const supervisorGroups = ref([])

const openNotificationModal = async () => {
    notificationTitle.value = ''
    notificationMessage.value = ''
    selectedRecipientType.value = 'trip'
    selectedRecipientId.value = null
    
    if (authStore.isSupervisor) {
        supervisorTrips.value = await notificationService.getSupervisorTrips(authStore.user?.id)
        supervisorGroups.value = await notificationService.getSupervisorGroups(authStore.user?.id)
    }
    
    isSendingNotification.value = true
}

// Trip Update State
const isSendingTripUpdate = ref(false)
const tripUpdateType = ref('SCHEDULE') // 'SCHEDULE' or 'ACTIVITY'
const tripUpdateContent = ref('')
const selectedTripId = ref(null)

const openTripUpdateModal = async () => {
    tripUpdateContent.value = ''
    tripUpdateType.value = 'SCHEDULE'
    selectedTripId.value = null
    
    if (authStore.isSupervisor) {
        supervisorTrips.value = await notificationService.getSupervisorTrips(authStore.user?.id)
    }
    
    isSendingTripUpdate.value = true
}

const sendTripUpdate = async () => {
    if (!tripUpdateContent.value.trim() || !selectedTripId.value) return
    
    try {
        await notificationService.sendTripUpdate(
            selectedTripId.value, 
            tripUpdateType.value, 
            tripUpdateContent.value, 
            authStore.user?.id
        )
        isSendingTripUpdate.value = false
    } catch (error) {
        console.error('Failed to send trip update:', error)
    }
}

const sendNotification = async () => {
    if (!notificationTitle.value.trim() || !notificationMessage.value.trim()) return
    
    try {
        if (authStore.isAdmin) {
            await notificationService.sendGeneralNotification(notificationTitle.value, notificationMessage.value)
        } else if (authStore.isSupervisor) {
            if (selectedRecipientType.value === 'trip' && selectedRecipientId.value) {
                await notificationService.sendTripNotification(selectedRecipientId.value, notificationTitle.value, notificationMessage.value, authStore.user?.id)
            } else if (selectedRecipientType.value === 'group' && selectedRecipientId.value) {
                await notificationService.sendGroupNotification(selectedRecipientId.value, notificationTitle.value, notificationMessage.value, authStore.user?.id)
            }
        }
        isSendingNotification.value = false
    } catch (error) {
        console.error('Failed to send notification:', error)
    }
}
</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- DASHBOARD DECORATION -->
    <div class="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
        <div class="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-[#E6D2B5]/5 rounded-full blur-[120px]"></div>
        <div class="absolute bottom-[-10%] right-[0%] w-[50%] h-[50%] bg-[#D4AF37]/5 rounded-full blur-[120px]"></div>
    </div>

    <!-- WELCOME SECTION -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
      <div class="space-y-1">
        <h2 class="text-4xl font-medium text-[#3E2723] tracking-tight">مرحباً بك، {{ authStore.user?.full_name?.split(' ')[0] || 'ضيفنا' }} 👋</h2>
        <p class="text-[#8D6E63] font-normal text-sm flex items-center gap-2">
            <Gem class="h-4 w-4 text-[#D4AF37]" />
            أهلاً بك في منصة نُسك لإدارة رحلات العمرة
        </p>
      </div>
      <div class="flex gap-4 items-center">
        <!-- Notification Center Link (Universal) - REVERTED TO LINK FOR STABILITY -->
        <router-link to="/notifications">
          <Button variant="ghost" class="relative rounded-2xl h-14 w-14 p-0 bg-white border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/10 shadow-sm transition-all hover:scale-105 active:scale-95">
            <Bell class="h-6 w-6" />
            <div 
              v-if="unreadNotificationsCount > 0" 
              class="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-red-500 text-white text-[10px] font-medium border-4 border-[#FDFCF5] flex items-center justify-center shadow-md"
            >
              {{ unreadNotificationsCount }}
            </div>
          </Button>
        </router-link>

        <Button v-if="authStore.isAdmin || authStore.isSupervisor" @click="openNotificationModal" class="bg-[#D4AF37] hover:bg-[#B59124] text-white rounded-2xl h-14 px-8 shadow-xl font-medium text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
          <Bell class="h-6 w-6" />
          {{ authStore.isAdmin ? 'إرسال إشعار عام' : 'إرسال إشعارات' }}
        </Button>
        <Button v-if="authStore.isSupervisor" @click="openTripUpdateModal" class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 px-8 shadow-xl font-medium text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
          <Plane class="h-6 w-6" />
          تحديثات الرحلة
        </Button>
        <router-link to="/messages">
          <Button class="bg-white border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/10 rounded-2xl h-14 px-8 shadow-sm font-medium text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
            <MessageSquare class="h-6 w-6" />
            الرسائل
          </Button>
        </router-link>
      </div>
    </div>

    <!-- MAIN STATS GRID -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
      
      <!-- Premium Profile Card -->
      <Card class="bg-white/60 backdrop-blur-xl border-[#E6D2B5]/40 shadow-2xl rounded-[3rem] overflow-hidden group hover:shadow-[0_20px_50px_rgba(230,210,181,0.4)] transition-all duration-700">
        <CardHeader class="pb-4">
          <div class="flex items-center justify-between">
            <CardTitle class="text-xl font-medium text-[#3E2723]">ملف المستخدم</CardTitle>
            <div class="bg-[#E6D2B5]/30 p-2 rounded-2xl">
              <UserCircle class="h-6 w-6 text-[#D4AF37]" />
            </div>
          </div>
        </CardHeader>
        <CardContent class="pt-4 space-y-6">
          <div v-if="authStore.user" class="space-y-5">
            <div class="flex flex-col gap-1 p-5 rounded-[2rem] bg-white/40 border border-[#E6D2B5]/20 shadow-sm transition-all hover:bg-white/80">
              <span class="text-[10px] text-[#C3A988] font-medium uppercase tracking-widest pl-2">الاسم الكامل</span>
              <span class="text-lg font-medium text-[#3E2723]">{{ authStore.user.full_name }}</span>
            </div>
            <div class="flex flex-col gap-1 p-5 rounded-[2rem] bg-white/40 border border-[#E6D2B5]/20 shadow-sm transition-all hover:bg-white/80">
              <span class="text-[10px] text-[#C3A988] font-medium uppercase tracking-widest pl-2">البريد المعتمد</span>
              <span class="text-sm font-medium text-[#3E2723]">{{ authStore.user.email }}</span>
            </div>
          </div>
          <div v-else class="text-center py-10 bg-white/20 rounded-[2rem] border border-dashed border-[#E6D2B5]">
             <p class="text-sm text-[#8D6E63] font-medium">يرجى تسجيل الدخول لعرض بياناتك</p>
             <router-link to="/login">
               <Button variant="link" class="text-[#D4AF37] font-medium mt-2 underline">تسجيل الدخول</Button>
             </router-link>
          </div>
        </CardContent>
      </Card>

      <!-- Account Status Card -->
      <Card class="bg-white/60 backdrop-blur-xl border-[#E6D2B5]/40 shadow-2xl rounded-[3rem] overflow-hidden group hover:shadow-[0_20px_50px_rgba(230,210,181,0.4)] transition-all duration-700">
        <CardHeader class="pb-4">
          <div class="flex items-center justify-between">
            <CardTitle class="text-xl font-medium text-[#3E2723]">حالة الحساب الرسمي</CardTitle>
            <div class="bg-[#E6D2B5]/30 p-2 rounded-2xl text-[#D4AF37]">
              <Shield class="h-6 w-6" />
            </div>
          </div>
        </CardHeader>
        <CardContent class="pt-4 space-y-6">
          <div class="space-y-5">
            <div class="flex items-center justify-between p-5 rounded-[2rem] bg-gradient-to-r from-white to-[#FDFCF5] border border-[#E6D2B5]/30 shadow-sm">
              <span class="text-sm text-[#8D6E63] font-medium flex items-center gap-2">
                 <Award class="h-4 w-4 text-[#D4AF37]" />
                 مرتبة العضوية
              </span>
              <span class="px-5 py-1.5 bg-[#3E2723] text-[#E6D2B5] text-[10px] font-medium rounded-full uppercase tracking-[0.1em] shadow-lg">
                  {{ authStore.roleLabel }}
              </span>
            </div>
            <div class="flex items-center justify-between p-5 rounded-[2rem] bg-gradient-to-r from-white to-[#FDFCF5] border border-[#E6D2B5]/30 shadow-sm">
              <span class="text-sm text-[#8D6E63] font-medium">حالة الارتباط</span>
              <div class="flex items-center gap-2 bg-green-50 px-4 py-1.5 rounded-full border border-green-100">
                 <span class="h-2 w-2 rounded-full bg-green-500"></span>
                 <span class="text-xs font-medium text-green-700">{{ authStore.user?.account_status || 'متصل' }}</span>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter class="pt-4 px-8 pb-10">
          <router-link to="/profile" class="w-full">
            <Button variant="outline" class="w-full h-12 border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/20 rounded-2xl font-medium text-xs transition-all ring-offset-background active:scale-95 group">
              إدارة إعدادات الملف
              <ChevronLeft class="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Button>
          </router-link>
        </CardFooter>
      </Card>

      <!-- Specialized Action Card (Permissions based) -->
       <Card v-if="authStore.isAdmin" class="bg-gradient-to-br from-[#3E2723] to-[#1A1613] text-white rounded-[3rem] shadow-2xl overflow-hidden group hover:scale-[1.02] transition-all duration-700 active:scale-[0.98]">
         <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none"></div>
         <CardHeader class="relative z-10 pt-10 px-10">
           <CardTitle class="text-2xl font-medium text-[#E6D2B5]">إدارة المنصة</CardTitle>
           <CardDescription class="text-[#8D6E63] font-medium text-sm">تحكم كامل في مخرجات نظام نُسك</CardDescription>
         </CardHeader>
         <CardContent class="relative z-10 flex flex-col items-center justify-center pt-2">

         </CardContent>
         <CardFooter class="relative z-10 px-10 pb-12">
            <Button class="w-full h-14 bg-[#E6D2B5] text-[#3E2723] hover:bg-white rounded-2xl font-medium text-lg transition-all shadow-[0_10px_20px_rgba(0,0,0,0.3)]">
                لوحة المشرفين
            </Button>
         </CardFooter>
       </Card>

       <!-- PILGRIM SPECIAL CARD -->
       <Card v-else class="bg-gradient-to-br from-[#D4AF37] to-[#B59124] text-white rounded-[3rem] shadow-2xl overflow-hidden group hover:shadow-[0_20px_45px_rgba(212,175,55,0.4)]">
          <CardHeader class="pt-8 px-10">
             <CardTitle class="text-white font-medium text-2xl flex items-center gap-2">
                بوابة الموظفين والشركاء
                <Gem class="h-6 w-6 text-white/50" />
             </CardTitle>
             <CardDescription class="text-white/80 font-normal">كل ما تحتاجه لرحلتك الإيمانية</CardDescription>
          </CardHeader>
          <CardContent class="px-10 py-4">
             <p class="text-sm font-medium leading-relaxed">تصفح باقات العمرة المخصصة لك، والخدمات اللوجستية، ومواعيد المجموعات بكل سهولة.</p>
          </CardContent>
          <CardFooter class="px-10 pb-10">
             <Button class="w-full h-12 bg-[#3E2723] text-[#E6D2B5] hover:bg-black rounded-2xl font-medium shadow-lg">استكشاف الخدمات</Button>
          </CardFooter>
       </Card>
    </div>



    <!-- DIGITAL PILGRIM ID CARD (USER ONLY) -->
    <div v-if="authStore.isUser" class="relative z-10">
        <Card class="bg-gradient-to-r from-[#3E2723] to-[#5D4037] text-[#E6D2B5] rounded-[3rem] shadow-2xl overflow-hidden relative min-h-[250px] flex flex-col md:flex-row items-center border border-[#E6D2B5]/30">
            <!-- Background Pattern -->
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10 pointer-events-none mix-blend-overlay"></div>
            
            <!-- Content -->
            <div class="flex-1 p-10 z-10 space-y-4 text-center md:text-right w-full">
                <div class="flex items-center justify-center md:justify-start gap-4 mb-2">
                    <div class="p-3 bg-[#D4AF37]/20 rounded-2xl backdrop-blur-md border border-[#D4AF37]/30">
                        <QrCode class="h-8 w-8 text-[#D4AF37]" />
                    </div>
                    <div>
                        <h3 class="text-3xl font-medium tracking-tight text-white">بطاقة الحاج الرقمية</h3>
                        <p class="text-[#E6D2B5]/80 font-normal text-sm">هويتك الرسمية في رحلة العمرة</p>
                    </div>
                </div>

                <div class="space-y-4 mt-6 bg-black/20 p-6 rounded-3xl border border-[#E6D2B5]/10 backdrop-blur-sm">
                    <div class="grid grid-cols-2 gap-4 text-sm">
                        <div class="flex flex-col">
                            <span class="text-[#C3A988] text-xs font-medium uppercase">الاسم الكامل</span>
                            <span class="text-white font-medium text-lg truncate">{{ authStore.user?.full_name }}</span>
                        </div>
                        <div class="flex flex-col">
                            <span class="text-[#C3A988] text-xs font-medium uppercase">رقم الجواز / الهوية</span>
                            <span class="text-white font-medium text-lg font-mono">{{ authStore.user?.passport_number || '---' }}</span>
                        </div>
                        <div class="flex flex-col">
                            <span class="text-[#C3A988] text-xs font-medium uppercase">الجنسية</span>
                            <span class="text-white font-medium text-lg">سعودي</span>
                        </div>
                        <div class="flex flex-col">
                            <span class="text-[#C3A988] text-xs font-medium uppercase">رقم التصريح</span>
                            <span class="text-white font-medium text-lg font-mono">NSK-{{ authStore.user?.id || '0000' }}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- QR Code Side -->
            <div class="p-10 md:pr-0 z-10 flex flex-col items-center justify-center gap-4">
                <div class="bg-white p-4 rounded-3xl shadow-[0_0_40px_rgba(212,175,55,0.2)] transform hover:scale-105 transition-transform duration-500">
                    <img 
                        :src="`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=NUSUK-ID-${authStore.user?.id || 'TEST'}`" 
                        alt="Digital ID QR" 
                        class="w-32 h-32 md:w-40 md:h-40 object-contain mix-blend-multiply opacity-90"
                    />
                </div>
                <p class="text-[10px] uppercase tracking-widest font-medium text-[#D4AF37] opacity-80">scan for verification</p>
            </div>
        </Card>
    </div>

    <!-- ANNOUNCEMENTS & NEWS FEED -->
    <div class="relative z-10 pt-10 border-t border-[#E6D2B5]/20">
        <div class="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="flex items-center gap-4">
                <div class="h-14 w-14 bg-gradient-to-br from-[#D4AF37] to-[#B59124] rounded-2xl shadow-xl flex items-center justify-center text-white">
                    <Megaphone class="h-7 w-7" />
                </div>
                <div>
                    <h3 class="text-3xl font-medium text-[#3E2723]">آخر الأخبار والتعميمات</h3>
                    <p class="text-[#8D6E63] font-normal text-sm">ابقَ على اطلاع بأحدث التنبيهات والعروض الحصرية</p>
                </div>
            </div>
            
            <router-link v-if="authStore.isAdmin" to="/announcements-mgmt">
                <Button class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-12 px-6 shadow-xl font-medium text-xs transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                    <Settings2 class="h-4 w-4" />
                    إدارة الإعلانات
                </Button>
            </router-link>
        </div>

        <!-- News Feed / Slider Style -->
        <div class="space-y-6">
            <div 
                v-for="ad in ads" 
                :key="ad.id"
                @click="openAdDetail(ad)"
                class="group cursor-pointer flex flex-col md:flex-row gap-6 bg-white/40 backdrop-blur-xl border border-[#E6D2B5]/30 rounded-[3rem] p-6 transition-all duration-500 hover:shadow-2xl hover:bg-white hover:-translate-y-1 overflow-hidden"
            >
                <!-- Image Section -->
                <div class="w-full md:w-64 h-44 rounded-[2rem] overflow-hidden shrink-0 shadow-lg group-hover:shadow-xl transition-all duration-500">
                    <img :src="getImageUrl(ad.imageUrl)" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                </div>

                <!-- Text Content -->
                <div class="flex-1 flex flex-col justify-center space-y-3 px-2">
                    <div class="flex items-center gap-3">
                        <Badge class="bg-[#3E2723]/5 text-[#3E2723] border-none font-medium px-3 py-1 rounded-lg text-[9px]">
                            {{ ad.category === 'OFFER' ? 'عرض خاص' : ad.category === 'TRIP' ? 'رحلة' : 'تنبيه هواء' }}
                        </Badge>
                        <span class="text-[10px] text-[#C3A988] font-medium uppercase tracking-widest">
                            {{ new Date(ad.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }) }}
                        </span>
                    </div>
                    <h4 class="text-2xl font-medium text-[#3E2723] group-hover:text-[#D4AF37] transition-colors leading-tight">
                        {{ ad.title }}
                    </h4>
                    <p class="text-[#8D6E63] font-normal text-sm leading-relaxed line-clamp-2 opacity-80 group-hover:opacity-100 transition-opacity">
                        {{ ad.description }}
                    </p>
                    <div class="pt-2 flex items-center gap-2 text-[10px] font-medium text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                        قراءة المزيد
                        <ChevronLeft class="h-3 w-3" />
                    </div>
                </div>
            </div>
        </div>
        
        <div v-if="ads.length === 0" class="py-20 text-center border-2 border-dashed border-[#E6D2B5]/30 rounded-[3rem]">
            <Megaphone class="h-12 w-12 text-[#C3A988] mx-auto mb-4 opacity-40" />
            <p class="text-[#8D6E63] font-medium">لا توجد إعلانات نشطة حالياً</p>
        </div>
    </div>

    <!-- PRAYER TIMES WIDGET -->
    <div v-if="prayerTimes" class="relative z-10 pt-10">
        <div class="bg-gradient-to-r from-[#3E2723] to-[#5D4037] rounded-[3rem] p-8 shadow-2xl border border-[#D4AF37]/20 relative overflow-hidden">
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-5 pointer-events-none"></div>
            
            <div class="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div class="flex items-center gap-4 text-white text-right">
                    <div class="h-14 w-14 bg-[#D4AF37] rounded-2xl flex items-center justify-center shadow-lg">
                        <Moon class="h-8 w-8 text-white" />
                    </div>
                    <div>
                        <h3 class="text-2xl font-medium">مواقيت الصلاة</h3>
                        <p class="text-[#E6D2B5] font-normal text-sm">حسب توقيت {{ authStore.user?.current_city === 'MADINAH' ? 'المدينة المنورة' : 'مكة المكرمة' }}</p>
                    </div>
                </div>

                <div class="grid grid-cols-3 sm:grid-cols-6 gap-4 w-full md:w-auto">
                    <div v-for="(time, name) in prayerTimes" :key="name" class="flex flex-col items-center bg-white/5 rounded-2xl p-4 border border-white/10 backdrop-blur-md min-w-[80px]">
                        <component :is="name === 'fajr' ? Sunrise : name === 'dhuhr' ? Sun : name === 'asr' ? Wind : name === 'maghrib' ? Sunset : Moon" class="h-5 w-5 text-[#D4AF37] mb-2" />
                        <span class="text-[10px] font-medium text-[#E6D2B5] uppercase">{{ name === 'fajr' ? 'الفجر' : name === 'sunrise' ? 'الشروق' : name === 'dhuhr' ? 'الظهر' : name === 'asr' ? 'العصر' : name === 'maghrib' ? 'المغرب' : 'العشاء' }}</span>
                        <span class="text-white font-medium text-sm">{{ time }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- RITUALS GUIDE SECTION -->
    <div class="relative z-10 pt-10 border-t border-[#E6D2B5]/20">
        <div class="mb-8 flex items-center justify-between">
            <div class="flex items-center gap-3">
                <div class="p-3 bg-[#3E2723] rounded-2xl shadow-lg">
                    <BookOpen class="h-6 w-6 text-[#E6D2B5]" />
                </div>
                <div>
                    <h3 class="text-3xl font-medium text-[#3E2723]">دليل الشعائر</h3>
                    <p class="text-[#8D6E63] font-normal text-sm">شرح ميسر لمناسك العمرة والأدعية والأذكار</p>
                </div>
            </div>
            
            <Button 
                v-if="authStore.isAdmin" 
                @click="openCreateGuide"
                class="bg-[#D4AF37] hover:bg-[#B59124] text-white rounded-2xl h-12 px-6 shadow-xl font-medium text-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
            >
                <Plus class="h-5 w-5" />
                إضافة مادة دينية
            </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div 
                v-for="guide in religiousGuides" 
                :key="guide.id"
                @click="openGuideDetail(guide)"
                class="group cursor-pointer relative bg-white border border-[#E6D2B5]/40 shadow-xl rounded-[3rem] p-8 transition-all duration-700 hover:shadow-[0_25px_50px_rgba(62,39,35,0.15)] hover:-translate-y-2 border-r-8"
                :class="guide.category === 'RITUAL' ? 'border-r-[#D4AF37]' : guide.category === 'DUAA' ? 'border-r-[#3E2723]' : 'border-r-[#8D6E63]'"
            >
                <!-- Admin Actions -->
                <div v-if="authStore.isAdmin" class="absolute top-4 left-4 z-20 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button @click.stop="openEditGuide(guide)" size="icon" variant="secondary" class="h-9 w-9 rounded-xl shadow-md bg-[#FDFCF5] text-[#3E2723] hover:bg-[#E6D2B5]/20">
                        <Edit class="h-4 w-4" />
                    </Button>
                    <Button @click.stop="openDeleteGuide(guide)" size="icon" variant="destructive" class="h-9 w-9 rounded-xl shadow-md bg-red-500 text-white hover:bg-red-600">
                        <Trash2 class="h-4 w-4" />
                    </Button>
                </div>

                <div class="space-y-4">
                    <div class="flex items-center gap-3">
                        <div class="h-10 w-10 rounded-xl flex items-center justify-center bg-[#FDFCF5] border border-[#E6D2B5]/30 shadow-sm">
                            <component :is="guide.category === 'RITUAL' ? Sparkles : guide.category === 'DUAA' ? Heart : BookOpen" class="h-5 w-5 text-[#D4AF37]" />
                        </div>
                        <Badge variant="outline" class="text-[9px] font-medium border-[#E6D2B5] text-[#8D6E63]">
                            {{ guide.category === 'RITUAL' ? 'منسك' : guide.category === 'DUAA' ? 'دعاء' : 'أذكار' }}
                        </Badge>
                    </div>
                    <h4 class="text-xl font-medium text-[#3E2723] leading-tight">{{ guide.title }}</h4>
                    <p class="text-[#8D6E63] font-medium text-sm line-clamp-2 leading-relaxed">
                        {{ guide.content }}
                    </p>
                </div>
            </div>
        </div>
    </div>

    <!-- RECENT ACTIVITY PLACER (Luxurious Design) -->
    <Card class="bg-white/60 backdrop-blur-xl border-[#E6D2B5]/30 shadow-2xl rounded-[3rem] relative z-10">
      <CardHeader class="border-b border-[#E6D2B5]/10 px-10 py-8">
        <div class="flex items-center gap-4">
            <div class="p-2.5 bg-[#D4AF37]/10 rounded-2xl">
                <CalendarDays class="h-6 w-6 text-[#D4AF37]" />
            </div>
            <CardTitle class="text-[#3E2723] font-medium text-2xl">الجدول الإيماني</CardTitle>
        </div>
      </CardHeader>
      <CardContent class="py-20 text-center space-y-4">
        <div class="bg-white/40 h-24 w-24 rounded-full flex items-center justify-center mx-auto border border-[#E6D2B5]/20 shadow-inner">
           <InfoIcon class="h-10 w-10 text-[#C3A988]/40" />
        </div>
        <p class="text-[#8D6E63] font-medium text-lg">لم يتم تعيين أي أنشطة قادمة بعد.</p>
        <p class="text-xs text-[#C3A988] font-medium max-w-sm mx-auto">سيظهر هنا جدول تحركاتك، مواعيد المناسك، والتنبيهات الهامة الخاصة بالمجموعة.</p>
      </CardContent>
    </Card>

    <!-- SUPERVISOR FIELD SERVICES & MONITORING -->
    <div v-if="authStore.isSupervisor" class="relative z-10 pt-10 border-t border-[#E6D2B5]/20">
        <div class="mb-6 flex items-center justify-between">
             <div class="flex items-center gap-3">
                <div class="p-3 bg-[#D4AF37] rounded-2xl shadow-lg">
                    <FileText class="h-6 w-6 text-white" />
                </div>
                <div>
                    <h3 class="text-3xl font-medium text-[#3E2723]">الخدمات الميدانية والرقابة</h3>
                    <p class="text-[#8D6E63] font-medium text-sm">تسجيل ملاحظات المعتمرين ومتابعة الأداء</p>
                </div>
             </div>
        </div>
        
        <div class="mb-10">
            <h4 class="text-xl font-medium text-[#3E2723] mb-4">أنشطة المتابعة الجارية</h4>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card v-for="activity in activities.filter(a => a.status !== 'COMPLETED')" :key="activity.id" class="border-[#E6D2B5]/40 bg-white/60 shadow-lg rounded-[2.5rem] overflow-hidden">
                <CardHeader class="pb-2">
                    <div class="flex justify-between items-start">
                        <Badge :class="getStatusBadge(activity.status).class" class="font-medium rounded-lg">
                            {{ getStatusBadge(activity.status).label }}
                        </Badge>
                        <span class="text-[10px] text-[#C3A988] font-medium uppercase tracking-widest">{{ activity.type }}</span>
                    </div>
                    <CardTitle class="text-xl font-medium text-[#3E2723] mt-2">{{ activity.title }}</CardTitle>
                    <CardDescription class="text-[#8D6E63] font-medium text-xs flex gap-2 items-center">
                        <span>{{ activity.location }}</span>
                        <span>•</span>
                        <span>{{ activity.duration }}</span>
                    </CardDescription>
                </CardHeader>
                <CardFooter class="pt-4 flex gap-3">
                    <Button 
                        v-if="activity.status === 'PENDING'"
                        @click="handleStatusUpdate(activity.id, 'IN_PROGRESS')"
                        class="w-full bg-[#3E2723] text-[#E6D2B5] hover:bg-black font-medium rounded-xl h-12 shadow-md transition-all active:scale-95"
                    >
                        بدء النشاط
                    </Button>
                    <Button 
                        v-if="activity.status === 'IN_PROGRESS'"
                        @click="handleStatusUpdate(activity.id, 'COMPLETED')"
                        class="w-full bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl h-12 shadow-md transition-all active:scale-95"
                    >
                        إنهاء النشاط
                    </Button>
                </CardFooter>
            </Card>
            
            <div v-if="activities.filter(a => a.status !== 'COMPLETED').length === 0" class="col-span-full py-10 text-center border-2 border-dashed border-[#E6D2B5]/30 rounded-[3rem]">
                <p class="text-[#8D6E63] font-medium">لا يوجد أنشطة معلقة حالياً</p>
            </div>
        </div>
    </div>

    <!-- SUPERVISOR HOUSING DASHBOARD INTEGRATION -->
    <div v-if="authStore.isSupervisor" class="relative z-10 pt-10 border-t border-[#E6D2B5]/20">
        <div class="mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div class="flex items-center gap-3">
                <div class="p-3 bg-[#3E2723] rounded-2xl shadow-lg">
                    <Shield class="h-6 w-6 text-[#D4AF37]" />
                </div>
                <div>
                    <h3 class="text-3xl font-medium text-[#3E2723]">لوحة إدارة التسكين</h3>
                    <p class="text-[#8D6E63] font-medium text-sm">متابعة توزيع المعتمرين على الغرف والوحدات</p>
                </div>
            </div>

            <!-- Dashboard Trip Chat Shortcut -->
            <div v-if="activeTrip" class="bg-[#D4AF37]/10 p-4 rounded-[2rem] border border-[#D4AF37]/20 flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-1000">
                <div class="h-12 w-12 bg-[#D4AF37] rounded-2xl flex items-center justify-center shadow-lg">
                    <MessageCircle class="h-6 w-6 text-white" />
                </div>
                <div>
                    <h4 class="text-md font-medium text-[#3E2723]">تنسيق الرحلة {{ activeTrip.flight_number }}</h4>
                    <Button @click="openTripChat" variant="link" class="text-[#8D6E63] font-medium text-xs p-0 h-auto hover:text-[#3E2723]">افتح قناة المحادثة الرسمية ➔</Button>
                </div>
            </div>
        </div>
        <!-- Embedding the Housing View directly -->
        <HousingManagement />
    </div>

    <!-- SEND NOTIFICATION MODAL -->
    <Dialog v-model:open="isSendingNotification">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg text-center">
                <div class="flex justify-center mb-2">
                    <Bell class="h-6 w-6 text-[#D4AF37]" />
                </div>
                <DialogTitle class="text-2xl font-medium text-[#3E2723] text-center">
                    {{ authStore.isAdmin ? 'إرسال إشعار عام' : 'إرسال إشعار للمجموعة' }}
                </DialogTitle>
                <DialogDescription class="font-medium text-[#8D6E63] mt-2 text-center">
                    {{ authStore.isAdmin ? 'سيتم إرسال هذا الإشعار لجميع المستخدمين' : 'اختر الرحلة أو المجموعة المستهدفة' }}
                </DialogDescription>
            </DialogHeader>

            <div class="p-8 space-y-6">
                <!-- Supervisor: Recipient Selection -->
                <div v-if="authStore.isSupervisor" class="space-y-4">
                    <Label class="font-medium text-[#3E2723] text-sm">نوع المستلم</Label>
                    <div class="flex gap-3">
                        <Button 
                            @click="selectedRecipientType = 'trip'" 
                            :class="selectedRecipientType === 'trip' ? 'bg-[#D4AF37] text-white' : 'bg-white text-[#3E2723] border-[#E6D2B5]'"
                            class="flex-1 rounded-xl h-12 font-medium transition-all"
                        >
                            رحلة
                        </Button>
                        <Button 
                            @click="selectedRecipientType = 'group'" 
                            :class="selectedRecipientType === 'group' ? 'bg-[#D4AF37] text-white' : 'bg-white text-[#3E2723] border-[#E6D2B5]'"
                            class="flex-1 rounded-xl h-12 font-medium transition-all"
                        >
                            مجموعة
                        </Button>
                    </div>

                    <div class="space-y-2">
                        <Label class="font-medium text-[#3E2723] text-sm">{{ selectedRecipientType === 'trip' ? 'اختر الرحلة' : 'اختر المجموعة' }}</Label>
                        <select 
                            v-model="selectedRecipientId" 
                            class="w-full h-12 rounded-xl border border-[#E6D2B5]/60 bg-white px-4 font-medium text-sm text-[#3E2723] focus:ring-2 focus:ring-[#D4AF37]/20 outline-none"
                        >
                            <option :value="null">-- اختر --</option>
                            <option 
                                v-for="item in (selectedRecipientType === 'trip' ? supervisorTrips : supervisorGroups)" 
                                :key="item.id" 
                                :value="item.id"
                            >
                                {{ item.name }}
                            </option>
                        </select>
                    </div>
                </div>

                <!-- Title -->
                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">عنوان الإشعار</Label>
                    <Input 
                        v-model="notificationTitle" 
                        placeholder="مثال: تحديث مهم للرحلة" 
                        class="h-12 rounded-xl border-[#E6D2B5]/60 font-medium text-sm"
                    />
                </div>

                <!-- Message -->
                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">نص الرسالة</Label>
                    <textarea 
                        v-model="notificationMessage" 
                        placeholder="اكتب رسالتك هنا..." 
                        class="w-full h-32 rounded-xl border border-[#E6D2B5]/60 bg-white p-4 font-medium text-sm text-[#3E2723] focus:ring-2 focus:ring-[#D4AF37]/20 outline-none resize-none"
                    ></textarea>
                </div>
            </div>

            <DialogFooter class="p-6 bg-white/20 flex justify-center gap-3">
                <Button 
                    variant="outline" 
                    @click="isSendingNotification = false" 
                    class="rounded-2xl h-12 px-6 font-medium border-[#E6D2B5]/60 hover:bg-[#E6D2B5]/20"
                >
                    إلغاء
                </Button>
                <Button 
                    @click="sendNotification" 
                    :disabled="!notificationTitle.trim() || !notificationMessage.trim() || (authStore.isSupervisor && !selectedRecipientId)"
                    class="rounded-2xl h-12 px-8 font-medium bg-[#D4AF37] hover:bg-[#B59124] text-white shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    <Send class="h-4 w-4" />
                    إرسال الإشعار
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- SEND TRIP UPDATE MODAL (SUPERVISOR ONLY) -->
    <Dialog v-model:open="isSendingTripUpdate">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg text-center">
                <div class="flex justify-center mb-2">
                    <Plane class="h-6 w-6 text-[#3E2723]" />
                </div>
                <DialogTitle class="text-2xl font-medium text-[#3E2723] text-center">
                    تحديثات الرحلة الميدانية
                </DialogTitle>
                <DialogDescription class="font-medium text-[#8D6E63] mt-2 text-center">
                    إرسال تحديثات فورية للمعتمرين حول الجداول والأنشطة
                </DialogDescription>
            </DialogHeader>

            <div class="p-8 space-y-6">
                <!-- Category Selection -->
                <div class="space-y-4">
                    <Label class="font-medium text-[#3E2723] text-sm">نوع التحديث</Label>
                    <div class="flex gap-3">
                        <Button 
                            @click="tripUpdateType = 'SCHEDULE'" 
                            :class="tripUpdateType === 'SCHEDULE' ? 'bg-[#3E2723] text-[#E6D2B5]' : 'bg-white text-[#3E2723] border-[#E6D2B5]'"
                            class="flex-1 rounded-xl h-12 font-medium transition-all"
                        >
                            تعديل جدول
                        </Button>
                        <Button 
                            @click="tripUpdateType = 'ACTIVITY'" 
                            :class="tripUpdateType === 'ACTIVITY' ? 'bg-[#3E2723] text-[#E6D2B5]' : 'bg-white text-[#3E2723] border-[#E6D2B5]'"
                            class="flex-1 rounded-xl h-12 font-medium transition-all"
                        >
                            نشاط جديد
                        </Button>
                    </div>
                </div>

                <!-- Trip Selection -->
                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">اختر الرحلة</Label>
                    <select 
                        v-model="selectedTripId" 
                        class="w-full h-12 rounded-xl border border-[#E6D2B5]/60 bg-white px-4 font-medium text-sm text-[#3E2723] focus:ring-2 focus:ring-[#3E2723]/20 outline-none"
                    >
                        <option :value="null">-- اختر الرحلة --</option>
                        <option 
                            v-for="trip in supervisorTrips" 
                            :key="trip.id" 
                            :value="trip.id"
                        >
                            {{ trip.name }}
                        </option>
                    </select>
                </div>

                <!-- Content -->
                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">تفاصيل التحديث</Label>
                    <textarea 
                        v-model="tripUpdateContent" 
                        placeholder="اكتب التحديث هنا (مثال: تم تقديم موعد التجمع للفجر...)" 
                        class="w-full h-32 rounded-xl border border-[#E6D2B5]/60 bg-white p-4 font-medium text-sm text-[#3E2723] focus:ring-2 focus:ring-[#3E2723]/20 outline-none resize-none"
                    ></textarea>
                </div>
            </div>

            <DialogFooter class="p-6 bg-white/20 flex justify-center gap-3">
                <Button 
                    variant="outline" 
                    @click="isSendingTripUpdate = false" 
                    class="rounded-2xl h-12 px-6 font-medium border-[#E6D2B5]/60 hover:bg-[#E6D2B5]/20"
                >
                    إلغاء
                </Button>
                <Button 
                    @click="sendTripUpdate" 
                    :disabled="!tripUpdateContent.trim() || !selectedTripId"
                    class="rounded-2xl h-12 px-8 font-medium bg-[#3E2723] text-[#E6D2B5] hover:bg-black shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    <Send class="h-4 w-4" />
                    إرسال التحديث
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- AD DETAIL MODAL -->
    <Dialog v-model:open="isAdDetailModalOpen">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right ring-0 outline-none">
            <div class="h-48 relative">
                <img :src="getImageUrl(selectedAd?.imageUrl)" class="w-full h-full object-cover" />
                <div class="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                <Button @click="isAdDetailModalOpen = false" variant="ghost" class="absolute top-4 right-4 h-10 w-10 p-0 rounded-full bg-black/20 backdrop-blur-md text-white hover:bg-black/40">
                    <X class="h-5 w-5" />
                </Button>
            </div>
            <div class="p-8 space-y-4 text-center">
                <div class="flex justify-center">
                   <Badge class="bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 font-medium px-4 py-1 text-[10px] rounded-full">
                       {{ selectedAd?.category === 'OFFER' ? 'عرض خاص' : 'رحلة مميزة' }}
                   </Badge>
                </div>
                <DialogTitle class="text-2xl font-medium text-[#3E2723] text-center">
                    {{ selectedAd?.title }}
                </DialogTitle>
                <div class="text-[#8D6E63] font-medium text-sm leading-relaxed text-center px-4">
                    {{ selectedAd?.description }}
                </div>
                <div class="pt-6">
                    <Button class="w-full bg-[#3E2723] text-[#E6D2B5] hover:bg-black rounded-2xl h-14 font-medium text-lg transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2">
                        <Star class="h-5 w-5 text-[#D4AF37]" />
                        احجز الآن
                    </Button>
                </div>
            </div>
        </DialogContent>
    </Dialog>


    <!-- GUIDE DETAIL MODAL -->
    <Dialog v-model:open="isGuideDetailModalOpen">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right ring-0 outline-none">
            <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-[#3E2723] text-center">
                <div class="flex justify-center mb-2">
                    <div class="h-12 w-12 bg-[#D4AF37] rounded-2xl flex items-center justify-center shadow-lg">
                        <BookOpen class="h-6 w-6 text-white" />
                    </div>
                </div>
                <DialogTitle class="text-2xl font-medium text-white text-center">
                    {{ selectedGuide?.title }}
                </DialogTitle>
                <div class="flex justify-center mt-2">
                    <Badge class="bg-white/10 text-[#E6D2B5] border-white/20 font-medium px-4 py-1 text-[10px] rounded-full">
                        {{ selectedGuide?.category === 'RITUAL' ? 'دليل الشعائر' : 'دعاء مأثور' }}
                    </Badge>
                </div>
            </DialogHeader>
            <div class="p-10 space-y-6">
                <div class="text-[#3E2723] font-medium text-lg leading-loose text-center px-4 whitespace-pre-wrap">
                    {{ selectedGuide?.content }}
                </div>
                <div class="pt-6 flex justify-center">
                    <Button @click="isGuideDetailModalOpen = false" class="bg-[#3E2723] text-[#E6D2B5] hover:bg-black rounded-2xl h-12 px-10 font-medium transition-all shadow-xl active:scale-95">
                        فهمت
                    </Button>
                </div>
            </div>
        </DialogContent>
    </Dialog>

    <!-- GUIDE MANAGEMENT MODAL (Admin) -->
    <Dialog v-model:open="isGuideManagementModalOpen">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right ring-0 outline-none">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg text-center">
                <div class="flex justify-center mb-2">
                    <BookOpen class="h-6 w-6 text-[#D4AF37]" />
                </div>
                <DialogTitle class="text-2xl font-medium text-[#3E2723] text-center">
                    {{ isEditingGuide ? 'تعديل مادة دينية' : 'إضافة مادة دينية' }}
                </DialogTitle>
            </DialogHeader>

            <div class="p-8 space-y-6">
                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">العنوان</Label>
                    <Input v-model="guideForm.title" placeholder="مثال: دعاء دخول المسجد" class="h-12 rounded-xl border-[#E6D2B5]/60 font-medium text-sm" />
                </div>
                
                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">التصنيف</Label>
                    <select v-model="guideForm.category" class="w-full h-12 rounded-xl border border-[#E6D2B5]/60 bg-white px-4 font-medium text-sm text-[#3E2723] outline-none">
                        <option value="RITUAL">منسك</option>
                        <option value="DUAA">دعاء</option>
                        <option value="AZKAR">أذكار</option>
                    </select>
                </div>

                <div class="space-y-2">
                    <Label class="font-medium text-[#3E2723] text-sm">المحتوى</Label>
                    <Textarea v-model="guideForm.content" placeholder="اكتب النص هنا..." class="min-h-[150px] rounded-xl border-[#E6D2B5]/60 font-medium text-sm resize-none" />
                </div>
            </div>

            <DialogFooter class="p-6 bg-white/20 flex justify-center gap-3">
                <Button variant="outline" @click="isGuideManagementModalOpen = false" class="rounded-2xl h-12 px-6 font-medium border-[#E6D2B5]/60 hover:bg-[#E6D2B5]/20">
                    إلغاء
                </Button>
                <Button @click="saveGuide" class="rounded-2xl h-12 px-8 font-medium bg-[#3E2723] text-white hover:bg-black shadow-lg transition-all active:scale-95 flex items-center gap-2">
                    <CheckCircle class="h-4 w-4" />
                    {{ isEditingGuide ? 'تحديث' : 'حفظ' }}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- DELETE GUIDE CONFIRMATION (Admin) -->
    <Dialog v-model:open="isDeleteGuideConfirmOpen">
        <DialogContent class="max-w-[350px] bg-[#FDFCF5] border-[#E6D2B5] rounded-[2rem] shadow-2xl p-8 text-center ring-0 focus:ring-0 outline-none">
            <div class="flex flex-col items-center gap-4">
                <div class="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center text-red-600 mb-2">
                    <Trash2 class="h-8 w-8" />
                </div>
                <h3 class="text-xl font-medium text-[#3E2723] text-center">حذف المحتوى؟</h3>
                <p class="text-[#8D6E63] font-medium text-sm leading-relaxed text-center">
                    هل أنت متأكد من رغبتك في حذف هذا المحتوى الديني؟
                </p>
                <div class="flex gap-3 w-full mt-4">
                    <Button @click="isDeleteGuideConfirmOpen = false" variant="outline" class="flex-1 rounded-xl h-12 font-medium border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/10">إلغاء</Button>
                    <Button @click="confirmDeleteGuide" class="flex-1 rounded-xl h-12 font-medium bg-red-500 text-white hover:bg-red-600">حذف</Button>
                </div>
            </div>
        </DialogContent>
    </Dialog>

    <!-- TRIP CHAT CHANNEL MODAL -->
    <Dialog v-model:open="isTripChatOpen">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right flex flex-col h-[70vh]">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#3E2723] text-center flex-shrink-0 relative">
                <div class="flex justify-center mb-2">
                    <div class="h-12 w-12 bg-[#D4AF37] rounded-2xl flex items-center justify-center shadow-lg">
                        <MessageCircle class="h-6 w-6 text-white" />
                    </div>
                </div>
                <DialogTitle class="text-xl font-medium text-white text-center">
                    قناة تنسيق الرحلة
                </DialogTitle>
                <DialogDescription class="text-[#E6D2B5] font-medium text-xs text-center mt-1">
                    {{ activeTrip?.flight_number }} - {{ activeTrip?.airline }}
                </DialogDescription>
                <Button @click="isTripChatOpen = false" variant="ghost" class="absolute top-4 left-4 h-8 w-8 p-0 text-white/50 hover:text-white hover:bg-white/10 rounded-full">
                    <X class="h-5 w-5" />
                </Button>
            </DialogHeader>

            <div class="flex-grow overflow-y-auto p-6 space-y-4 custom-scroll bg-[#FDFCF5]">
                <div v-for="msg in tripMessages" :key="msg.id" 
                     :class="['flex flex-col', msg.isSystem ? 'items-center' : (msg.senderId === (authStore.user?.id || 'TEST') ? 'items-start' : 'items-end')]">
                    
                    <div v-if="msg.isSystem" class="bg-[#E6D2B5]/20 text-[#8D6E63] text-[10px] font-medium px-4 py-2 rounded-full border border-[#E6D2B5]/40 text-center max-w-[80%]">
                        {{ msg.text }}
                    </div>
                    
                    <template v-else>
                        <div class="flex items-center gap-2 mb-1 px-1">
                            <span class="text-[10px] font-medium text-[#C3A988] uppercase tracking-tighter">{{ msg.senderName }}</span>
                            <span class="text-[8px] text-[#C3A988] opacity-60">{{ new Date(msg.sentAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }}</span>
                        </div>
                        <div :class="[
                            'max-w-[85%] p-4 rounded-2xl font-medium text-sm shadow-sm border leading-relaxed',
                            msg.senderId === (authStore.user?.id || 'TEST') 
                                ? 'bg-[#3E2723] text-[#E6D2B5] border-[#3E2723] rounded-tr-none' 
                                : 'bg-white text-[#3E2723] border-[#E6D2B5]/60 rounded-tl-none'
                        ]">
                            {{ msg.text }}
                        </div>
                    </template>
                </div>
            </div>

            <div class="p-6 bg-white border-t border-[#E6D2B5]/20 flex-shrink-0">
                <div class="relative flex items-center bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/60 p-1 shadow-inner focus-within:ring-2 focus-within:ring-[#D4AF37]/20 transition-all">
                    <Input 
                        v-model="newMessageContent" 
                        @keyup.enter="sendTripMessage"
                        placeholder="اكتب رسالة التنسيق هنا..." 
                        class="border-none bg-transparent h-12 pr-4 font-medium text-sm focus-visible:ring-0"
                    />
                    <Button @click="sendTripMessage" size="icon" class="h-10 w-10 rounded-xl bg-[#3E2723] hover:bg-black text-[#E6D2B5] transition-all active:scale-95 ml-1">
                        <Send class="h-5 w-5" />
                    </Button>
                </div>
                <p class="text-[10px] text-[#C3A988] font-medium text-center mt-3 uppercase tracking-widest">Coordinated by NUSUK Admin & Supervisor</p>
            </div>
        </DialogContent>
    </Dialog>

  </div>
</template>

<style scoped>
.font-sans {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

/* Base animations */
.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slide-in-from-bottom {
  from { transform: translateY(40px); }
  to { transform: translateY(0); }
}

.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }

@keyframes slide-in-from-left {
  from { transform: translateX(-20px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
.slide-in-from-left-4 { animation-name: slide-in-from-left; }

::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 20px;
}
</style>
