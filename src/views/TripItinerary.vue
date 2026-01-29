<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { tripService } from '@/services/tripService'
import { bookingService } from '@/services/bookingService'
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Bus, 
  Plane, 
  Milestone, 
  Info, 
  X,
  ChevronRight,
  ShieldAlert,
  Flag,
  Navigation,
  Activity,
  User,
  History
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'

const authStore = useAuthStore()
const trip = ref(null)
const selectedActivity = ref(null)
const isModalOpen = ref(false)

onMounted(async () => {
  if (authStore.user) {
    // 1. Find pilgrim's active booking to get packageId
    const bookings = await bookingService.getBookings(authStore.user.id, false)
    const activeBooking = bookings.find(b => ['CONFIRMED', 'PENDING_EDIT'].includes(b.status))
    
    if (activeBooking) {
      // 2. Fetch trip itinerary for that package
      trip.value = await tripService.getPilgrimTrip(activeBooking.packageId)
    }
  }
})

const openActivityDetails = (activity) => {
  selectedActivity.value = activity
  isModalOpen.value = true
}

const getActivityIcon = (type) => {
  switch (type) {
    case 'TRANSPORT': return Bus
    case 'VISIT': return MapPin
    case 'ACTIVITY': return Activity
    default: return Milestone
  }
}

const getActivityColor = (type) => {
  switch (type) {
    case 'TRANSPORT': return 'bg-blue-100 text-blue-600 border-blue-200'
    case 'VISIT': return 'bg-amber-100 text-amber-600 border-amber-200'
    case 'ACTIVITY': return 'bg-green-100 text-green-600 border-green-200'
    default: return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <Calendar class="h-8 w-8 text-[#D4AF37]" />
          الجدول الزمني للرحلة
        </h1>
        <p class="text-[#8D6E63] font-medium">البرنامج اليومي التفصيلي لرحلتك الإيمانية</p>
      </div>
      
      <div v-if="trip" class="bg-white/60 backdrop-blur-xl px-6 py-3 rounded-2xl border border-[#E6D2B5]/40 flex items-center gap-4 shadow-sm">
          <div class="p-2 bg-[#3E2723]/5 rounded-xl">
              <Flag class="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
              <p class="text-[9px] font-black text-[#C3A988] uppercase tracking-widest leading-none mb-1">الرحلة الحالية</p>
              <p class="text-sm font-black text-[#3E2723]">{{ trip.flight_number }} - {{ trip.airline }}</p>
          </div>
      </div>
    </div>

    <div v-if="trip && trip.itinerary" class="relative">
      <!-- Vertical Timeline Path -->
      <div class="absolute right-[21px] top-6 bottom-6 w-1 bg-gradient-to-b from-[#D4AF37] via-[#E6D2B5] to-[#D4AF37]/20 rounded-full hidden md:block"></div>

      <div class="space-y-12">
        <div v-for="day in trip.itinerary" :key="day.day" class="space-y-6">
          <!-- Day Header -->
          <div class="flex items-center gap-4 relative z-10">
            <div class="h-11 w-11 rounded-2xl bg-[#3E2723] border-4 border-white shadow-xl flex items-center justify-center text-[#D4AF37] shrink-0">
               <History class="h-5 w-5" />
            </div>
            <div class="bg-white/80 backdrop-blur px-6 py-2 rounded-2xl border border-[#E6D2B5]/30 shadow-sm">
               <h2 class="text-lg font-black text-[#3E2723]">{{ day.day }} <span class="text-[#C3A988] text-sm mx-2">|</span> <span class="text-[#8D6E63] font-bold text-sm">{{ day.date }}</span></h2>
            </div>
          </div>

          <!-- Activities in Day -->
          <div class="space-y-4 pr-0 md:pr-14">
            <div 
              v-for="activity in day.activities" 
              :key="activity.id"
              @click="openActivityDetails(activity)"
              class="group relative bg-white border border-[#E6D2B5]/30 hover:border-[#D4AF37]/40 rounded-[2rem] p-6 shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer overflow-hidden"
            >
              <div class="flex flex-col md:flex-row md:items-center gap-6">
                 <!-- Icon & Time -->
                 <div class="flex items-center gap-4 shrink-0">
                    <div :class="['h-14 w-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-110', getActivityColor(activity.type)]">
                       <component :is="getActivityIcon(activity.type)" class="h-6 w-6" />
                    </div>
                    <div class="space-y-0.5">
                       <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest">التوقيت</p>
                       <p class="text-sm font-black text-[#3E2723]">{{ activity.time }}</p>
                    </div>
                 </div>

                 <!-- Content -->
                 <div class="flex-1 space-y-2">
                    <h3 class="text-xl font-black text-[#3E2723] group-hover:text-[#D4AF37] transition-colors">{{ activity.title }}</h3>
                    <div class="flex items-center gap-2 text-[#8D6E63] font-bold text-xs">
                       <MapPin class="h-3.5 w-3.5 text-[#D4AF37]" />
                       {{ activity.location }}
                    </div>
                    <p class="text-xs text-[#8D6E63] line-clamp-1 group-hover:line-clamp-none transition-all duration-500">{{ activity.description }}</p>
                 </div>

                 <!-- Action -->
                 <div class="shrink-0 flex justify-end">
                    <div class="h-10 w-10 rounded-xl bg-[#FDFCF5] border border-[#E6D2B5]/20 flex items-center justify-center text-[#C3A988] group-hover:bg-[#3E2723] group-hover:text-white transition-all">
                       <ChevronRight class="h-5 w-5 rotate-180" />
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="py-20 text-center bg-white/40 backdrop-blur rounded-[3rem] border border-dashed border-[#E6D2B5]">
       <Milestone class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
       <h3 class="text-xl font-black text-[#3E2723]">لا يوجد جدول زمني متاح حالياً</h3>
       <p class="text-[#8D6E63] font-bold mt-2">سيتم تحديث الجدول بمجرد تأكيد تفاصيل رحلتك من قبل الإدارة</p>
    </div>

    <!-- Small Centered Activity Details Modal -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="max-w-[450px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
             <div :class="['h-12 w-12 rounded-2xl flex items-center justify-center shadow-lg', getActivityColor(selectedActivity?.type)]">
                <component :is="getActivityIcon(selectedActivity?.type)" class="h-6 w-6" />
             </div>
             <div>
                <DialogTitle class="text-xl font-black text-[#3E2723]">تفاصيل النشاط</DialogTitle>
                <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest mt-0.5">{{ selectedActivity?.time }}</p>
             </div>
          </div>
          <Button @click="isModalOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
             <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
          <div class="space-y-3">
             <h3 class="text-2xl font-black text-[#3E2723] leading-tight text-center">{{ selectedActivity?.title }}</h3>
             <div class="flex items-center justify-center gap-2 text-sm text-[#8D6E63] font-bold">
                <MapPin class="h-4 w-4 text-[#D4AF37]" />
                {{ selectedActivity?.location }}
             </div>
          </div>

          <Separator class="bg-[#E6D2B5]/20" />

          <div class="space-y-4">
             <div class="space-y-2">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest px-2">وصف النشاط</p>
                <div class="p-5 bg-[#FDFCF5] border border-[#E6D2B5]/20 rounded-[1.5rem] relative">
                   <p class="text-sm text-[#3E2723] font-medium leading-relaxed">{{ selectedActivity?.description }}</p>
                   <Info class="h-4 w-4 text-[#D4AF37] absolute -top-2 -right-2 bg-white rounded-full" />
                </div>
             </div>

             <div class="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3 text-right">
                <ShieldAlert class="h-4 w-4 text-blue-500 shrink-0" />
                <p class="text-[10px] text-blue-700 font-bold leading-relaxed">يرجى التواجد في الموقع المحدد قبل الموعد بـ 15 دقيقة على الأقل لضمان انسيابية البرنامج.</p>
             </div>
          </div>
        </div>

        <div class="px-8 py-4 bg-[#3E2723] flex items-center justify-between">
           <div class="flex items-center gap-2">
              <Navigation class="h-4 w-4 text-[#D4AF37]" />
              <p class="text-[10px] text-[#E6D2B5] font-black uppercase tracking-widest leading-none">موقع النشاط</p>
           </div>
           <Button variant="ghost" class="h-8 text-[10px] font-black text-[#D4AF37] hover:bg-white/10 uppercase tracking-widest px-0">فتح في الخريطة</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
.custom-scroll::-webkit-scrollbar {
  width: 4px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 10px;
}
</style>
