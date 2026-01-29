<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { notificationService } from '@/services/notificationService'
import { 
  Bell, 
  CheckCircle, 
  Clock, 
  ChevronLeft,
  Info,
  AlertTriangle,
  CreditCard,
  Plane,
  Inbox
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

const authStore = useAuthStore()
const notifications = ref([])
const selectedNotification = ref(null)
const isDetailModalOpen = ref(false)

const currentUser = computed(() => ({
  id: authStore.user?.id || 999,
  role: authStore.user?.role || 'USER',
  tripId: authStore.user?.tripId || 1
}))

const loadNotifications = async () => {
    try {
        notifications.value = await notificationService.getUserNotifications(currentUser.value)
    } catch (error) {
        console.error('Failed to load notifications:', error)
    }
}

const openDetail = async (notif) => {
    selectedNotification.value = notif
    isDetailModalOpen.value = true
    if (!notif.read) {
        await notificationService.markAsRead(notif.id)
        // Update local state instead of reloading everything
        notif.read = true
    }
}

const getIcon = (type) => {
    switch (type) {
        case 'BOOKING_ALERT': return Inbox
        case 'PAYMENT_ALERT': return CreditCard
        case 'TRIP_UPDATE': return Plane
        case 'PERSONAL_ALERT': return Info
        case 'GENERAL': return Bell
        default: return Info
    }
}

const getIconColor = (type) => {
    switch (type) {
        case 'BOOKING_ALERT': return 'text-blue-500'
        case 'PAYMENT_ALERT': return 'text-red-500'
        case 'TRIP_UPDATE': return 'text-[#3E2723]'
        case 'PERSONAL_ALERT': return 'text-green-500'
        case 'GENERAL': return 'text-[#D4AF37]'
        default: return 'text-gray-500'
    }
}

const formatTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
}

const formatDateLine = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })
}

onMounted(loadNotifications)
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-8 p-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header -->
    <div class="flex items-center justify-between bg-white/40 backdrop-blur-md p-8 rounded-[3rem] border border-[#E6D2B5]/30 shadow-xl">
      <div class="flex items-center gap-6">
        <div class="h-16 w-16 bg-[#3E2723] rounded-3xl flex items-center justify-center shadow-lg">
          <Bell class="h-8 w-8 text-[#E6D2B5]" />
        </div>
        <div>
          <h1 class="text-3xl font-black text-[#3E2723]">مركز التنبيهات</h1>
          <p class="text-[#8D6E63] font-bold mt-1">تابع آخر التحديثات والإشعارات الخاصة بك</p>
        </div>
      </div>
      <router-link to="/">
        <Button variant="ghost" class="rounded-2xl h-12 px-6 font-black text-[#3E2723] hover:bg-[#E6D2B5]/20 gap-2">
          <ChevronLeft class="h-5 w-5 rotate-180" />
          العودة للرئيسية
        </Button>
      </router-link>
    </div>

    <!-- Notification List -->
    <div class="bg-white/40 backdrop-blur-md rounded-[3rem] border border-[#E6D2B5]/30 shadow-xl overflow-hidden">
      <ScrollArea class="h-[600px]">
        <div v-if="notifications.length > 0" class="divide-y divide-[#E6D2B5]/10">
          <button 
            v-for="notif in notifications" 
            :key="notif.id"
            @click="openDetail(notif)"
            :class="[
              'w-full p-8 flex items-start gap-6 transition-all text-right hover:bg-[#E6D2B5]/10 group',
              !notif.read ? 'bg-[#D4AF37]/5' : ''
            ]"
          >
            <div :class="[
              'h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110',
              !notif.read ? 'bg-white' : 'bg-[#FDFCF5]'
            ]">
              <component :is="getIcon(notif.type)" :class="['h-6 w-6', getIconColor(notif.type)]" />
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex justify-between items-start mb-2">
                <h3 :class="['text-xl truncate', !notif.read ? 'font-black text-[#3E2723]' : 'font-bold text-[#8D6E63]']">
                  {{ notif.title }}
                </h3>
                <span class="text-xs font-bold text-[#C3A988] shrink-0">
                  {{ formatTime(notif.sentAt) }}
                </span>
              </div>
              <p :class="['text-sm line-clamp-2 leading-relaxed mb-3', !notif.read ? 'font-bold text-[#3E2723]/80' : 'font-medium text-[#8D6E63]/70']">
                {{ notif.message }}
              </p>
              <div class="flex items-center gap-4">
                <Badge variant="outline" class="rounded-lg border-[#E6D2B5] text-[10px] font-black text-[#8D6E63]">
                  {{ notif.sentBy }}
                </Badge>
                <div v-if="!notif.read" class="flex items-center gap-1">
                    <div class="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></div>
                    <span class="text-[10px] font-black text-[#D4AF37]">جديد</span>
                </div>
              </div>
            </div>
          </button>
        </div>

        <!-- Empty State -->
        <div v-else class="py-32 text-center px-12">
          <div class="bg-[#E6D2B5]/20 h-24 w-24 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
            <Inbox class="h-12 w-12 text-[#C3A988]" />
          </div>
          <h3 class="text-2xl font-black text-[#3E2723] mb-2">لا يوجد تنبيهات حالياً</h3>
          <p class="text-[#8D6E63] font-bold max-w-sm mx-auto leading-relaxed">
            عندما تتلقى تنبيهات جديدة تتعلق برحلتك أو حسابك، ستظهر جميعها هنا.
          </p>
        </div>
      </ScrollArea>
    </div>

    <!-- NOTIFICATION DETAIL MODAL (Small & Centered) -->
    <Dialog v-model:open="isDetailModalOpen">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-8 py-8 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg text-center">
            <div class="flex justify-center mb-4">
                <div class="h-16 w-16 rounded-3xl bg-white shadow-xl flex items-center justify-center">
                    <component 
                        v-if="selectedNotification"
                        :is="getIcon(selectedNotification.type)" 
                        :class="['h-8 w-8', getIconColor(selectedNotification.type)]" 
                    />
                </div>
            </div>
            <DialogTitle class="text-2xl font-black text-[#3E2723] text-center px-4">
                {{ selectedNotification?.title }}
            </DialogTitle>
            <DialogDescription class="font-bold text-[#C3A988] mt-2 flex items-center justify-center gap-2">
                <Clock class="h-3 w-3" />
                {{ selectedNotification ? formatDateLine(selectedNotification.sentAt) : '' }}
                -
                {{ selectedNotification ? formatTime(selectedNotification.sentAt) : '' }}
            </DialogDescription>
        </DialogHeader>

        <div class="p-10 text-center">
          <p class="text-lg font-bold text-[#3E2723] leading-loose">
            {{ selectedNotification?.message }}
          </p>
          
          <div v-if="selectedNotification?.type === 'TRIP_UPDATE'" class="mt-8 p-4 bg-[#D4AF37]/10 rounded-2xl border border-[#D4AF37]/20">
              <p class="text-[#D4AF37] font-black text-xs">تنبيه هام من المشرف</p>
              <p class="text-[#8D6E63] font-bold text-[10px] mt-1 italic">يرجى الالتزام بالتعليمات المذكورة أعلاه لضمان سلامة الرحلة</p>
          </div>
        </div>

        <DialogFooter class="p-8 bg-white/20 border-t border-[#E6D2B5]/10">
          <Button 
            @click="isDetailModalOpen = false" 
            class="w-full rounded-2xl h-14 font-black bg-[#3E2723] text-[#E6D2B5] hover:bg-black shadow-lg transition-all active:scale-95"
          >
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
.font-sans {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}
</style>
