<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import api from '@/lib/axios'
import { 
  ClipboardList, 
  History, 
  Calendar, 
  Tag, 
  Info, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ChevronRight,
  ArrowLeftRight,
  X 
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'

const authStore = useAuthStore()
const bookings = ref([])
const loading = ref(true)
const selectedBooking = ref(null)
const isDetailsOpen = ref(false)

const fetchBookings = async () => {
    try {
        const response = await api.get('/my-bookings');
        // تفريغ البيانات ومطابقتها مع الواجهة
        bookings.value = (response.data.bookings || response.data).map(b => ({
            id: b.id,
            bookingRef: b.booking_ref || `#${b.id}`,
            // محاولة جلب اسم الرحلة أو الباقة
            tripName: b.trip?.name || b.trip?.trip_name || b.package?.package_name || 'رحلة غير محددة',
            status: b.status,
            // تنسيق التواريخ
            startDate: b.trip?.start_date || b.booking_date,
            endDate: b.trip?.end_date || '',
            price: b.total_price,
            companions: b.companions_count || 1,
            created_at: new Date(b.created_at).toLocaleDateString('ar-SA'),
            description: b.package?.description || '',
            duration: b.package?.duration_days ? `${b.package.duration_days} يوم` : ''
        }));
    } catch (e) {
        console.error('Error fetching bookings:', e);
    } finally {
        loading.value = false;
    }
}

onMounted(() => {
  fetchBookings()
})

const currentBookings = computed(() => {
  return bookings.value.filter(b => ['PENDING', 'CONFIRMED', 'PENDING_EDIT', 'PENDING_CANCELLATION'].includes(b.status))
})

const pastBookings = computed(() => {
  return bookings.value.filter(b => ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(b.status))
})

const openDetails = (booking) => {
  selectedBooking.value = booking
  isDetailsOpen.value = true
}

const getStatusConfig = (status) => {
  const s = status?.toUpperCase()
  switch (s) {
    case 'CONFIRMED': return { label: 'مؤكد', class: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 }
    case 'PENDING': return { label: 'قيد المراجعة', class: 'bg-amber-100 text-amber-700 border-amber-200', icon: Clock }
    case 'COMPLETED': return { label: 'مكتملة', class: 'bg-blue-100 text-blue-700 border-blue-200', icon: CheckCircle2 }
    case 'CANCELLED': return { label: 'ملغى', class: 'bg-red-100 text-red-700 border-red-200', icon: XCircle }
    case 'REJECTED': return { label: 'مرفوض', class: 'bg-red-100 text-red-700 border-red-200', icon: XCircle }
    default: return { label: status, class: 'bg-slate-100 text-slate-700 border-slate-200', icon: Info }
  }
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 font-sans" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <History class="h-8 w-8 text-[#D4AF37]" />
          سجل حجوزاتي
        </h1>
        <p class="text-[#8D6E63] font-medium">تتبع مسار رحلتك الإيمانية وحالة حجوزاتك الحالية والسابقة</p>
      </div>
    </div>

    <!-- Tabs for Categorization -->
    <Tabs defaultValue="current" class="w-full">
      <TabsList class="bg-[#E6D2B5]/10 p-1 rounded-2xl border border-[#E6D2B5]/20 mb-8">
        <TabsTrigger 
          value="current" 
          class="rounded-xl px-8 py-2.5 font-black text-[15px] data-[state=active]:bg-[#3E2723] data-[state=active]:text-white transition-all"
        >
          الحجوزات القادمة
          <Badge v-if="currentBookings.length > 0" variant="secondary" class="mr-2 h-5 min-w-5 justify-center rounded-full bg-white/20 text-inherit">
            {{ currentBookings.length }}
          </Badge>
        </TabsTrigger>
        <TabsTrigger 
          value="past" 
          class="rounded-xl px-8 py-2.5 font-black text-[15px] data-[state=active]:bg-[#3E2723] data-[state=active]:text-white transition-all"
        >
          السجل التاريخي
        </TabsTrigger>
      </TabsList>

      <!-- Current BookingsContent -->
      <TabsContent value="current" class="space-y-4">
        <div v-if="loading" class="text-center py-20 text-[#8D6E63]">جاري تحميل الحجوزات...</div>
        <div v-else-if="currentBookings.length > 0" class="grid grid-cols-1 gap-4">
          <Card 
            v-for="booking in currentBookings" 
            :key="booking.id"
            @click="openDetails(booking)"
            class="group relative bg-white/60 backdrop-blur-md border-[#E6D2B5]/30 hover:border-[#D4AF37]/50 rounded-[2rem] shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer overflow-hidden p-0"
          >
            <CardContent class="p-0">
              <div class="flex flex-col md:flex-row">
                <!-- Status Strip -->
                <div :class="['w-2 md:w-3 shrink-0', getStatusConfig(booking.status).class.split(' ')[0]]"></div>
                
                <div class="flex-1 p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6">
                  <!-- Info Side -->
                  <div class="flex-1 space-y-3">
                    <div class="flex items-center gap-3">
                      <Badge :class="['rounded-lg font-black px-3 py-1', getStatusConfig(booking.status).class]">
                        <component :is="getStatusConfig(booking.status).icon" class="h-3.5 w-3.5 ml-1.5" />
                        {{ getStatusConfig(booking.status).label }}
                      </Badge>
                      <span class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest">المعرف: {{ booking.bookingRef }}</span>
                    </div>
                    <h3 class="text-xl font-black text-[#3E2723] group-hover:text-[#D4AF37] transition-colors leading-tight">
                      {{ booking.tripName }}
                    </h3>
                    <div class="flex flex-wrap items-center gap-y-2 gap-x-6">
                      <div class="flex items-center gap-2 text-sm text-[#8D6E63] font-bold">
                        <Calendar class="h-4 w-4 text-[#D4AF37]" />
                        <span>{{ booking.startDate }}</span>
                      </div>
                      <div class="flex items-center gap-2 text-sm text-[#8D6E63] font-bold">
                        <Tag class="h-4 w-4 text-[#D4AF37]" />
                        <span>{{ booking.price }} ر.س</span>
                      </div>
                    </div>
                  </div>

                  <!-- Action/Detail Button -->
                  <div class="shrink-0 flex items-center justify-between md:justify-end border-t md:border-none border-[#E6D2B5]/10 pt-4 md:pt-0">
                    <div class="md:hidden flex flex-col">
                       <p class="text-[10px] font-black text-[#C3A988] uppercase">اضغط للمعاينة</p>
                    </div>
                    <div class="h-12 w-12 rounded-2xl bg-[#FDFCF5] border border-[#E6D2B5]/30 flex items-center justify-center group-hover:bg-[#3E2723] group-hover:text-white transition-all shadow-sm">
                      <ChevronRight class="h-6 w-6 rotate-180" />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div v-else class="py-20 text-center bg-white/40 backdrop-blur rounded-[3rem] border border-dashed border-[#E6D2B5]">
          <ClipboardList class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
          <h3 class="text-xl font-black text-[#3E2723]">لا توجد حجوزات نشطة حالياً</h3>
          <p class="text-[#8D6E63] font-bold mt-2">استكشف باقاتنا المتاحة وابدأ رحلتك الآن</p>
          <Button variant="outline" class="mt-6 rounded-xl border-[#D4AF37] text-[#3E2723] font-black" @click="$router.push('/packages')">تصفح الباقات</Button>
        </div>
      </TabsContent>

      <!-- Past Bookings Content -->
      <TabsContent value="past" class="space-y-4">
        <div v-if="pastBookings.length > 0" class="grid grid-cols-1 gap-4 opacity-80">
          <Card 
            v-for="booking in pastBookings" 
            :key="booking.id"
            @click="openDetails(booking)"
            class="group bg-white/60 border-[#E6D2B5]/20 rounded-[2rem] shadow-sm hover:shadow-md transition-all cursor-pointer p-6 md:p-8"
          >
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
               <div class="space-y-2">
                  <div class="flex items-center gap-3">
                    <Badge :class="['rounded-lg font-bold text-[10px] px-2 py-0.5', getStatusConfig(booking.status).class]">
                      {{ getStatusConfig(booking.status).label }}
                    </Badge>
                    <span class="text-[10px] font-bold text-[#C3A988]">ID: {{ booking.bookingRef }}</span>
                  </div>
                  <h4 class="font-black text-[#3E2723]">{{ booking.tripName }}</h4>
                  <p class="text-xs text-[#8D6E63] font-bold">{{ booking.startDate }}</p>
               </div>
               <div class="text-left">
                  <p class="text-lg font-black text-[#3E2723]">{{ booking.price }} ر.س</p>
                  <p class="text-[10px] font-bold text-[#C3A988]">تمت في {{ booking.created_at }}</p>
               </div>
            </div>
          </Card>
        </div>
        <div v-else class="py-20 text-center border-none">
          <History class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
          <p class="text-[#8D6E63] font-bold">لا توجد حجوزات سابقة في سجلك</p>
        </div>
      </TabsContent>
    </Tabs>

    <!-- Small Centered Booking Details Modal -->
    <Dialog :open="isDetailsOpen" @update:open="isDetailsOpen = $event">
      <DialogContent class="max-w-[450px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
             <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center text-[#D4AF37] shadow-lg">
                <Info class="h-6 w-6" />
             </div>
             <div>
                <DialogTitle class="text-xl font-black text-[#3E2723]">تفاصيل الحجز</DialogTitle>
                <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest mt-0.5">المرجع: {{ selectedBooking?.bookingRef }}</p>
             </div>
          </div>
          <Button @click="isDetailsOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
             <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
          <!-- Status & Main Title -->
          <div class="space-y-4 text-center">
             <Badge :class="['h-8 px-4 font-black rounded-lg border-none mx-auto', getStatusConfig(selectedBooking?.status).class]">
                <component :is="getStatusConfig(selectedBooking?.status).icon" class="h-4 w-4 ml-2" />
                {{ getStatusConfig(selectedBooking?.status).label }}
             </Badge>
             <h3 class="text-2xl font-black text-[#3E2723] leading-tight">{{ selectedBooking?.tripName }}</h3>
          </div>

          <Separator class="bg-[#E6D2B5]/20" />

          <!-- Details Grid -->
          <div class="grid grid-cols-2 gap-6 bg-[#FDFCF5] p-6 rounded-[2rem] border border-[#E6D2B5]/20">
             <div class="space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <Calendar class="h-3 w-3" /> تاريخ البدء
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedBooking?.startDate || 'غير محدد' }}</p>
             </div>
             <div class="space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <Clock class="h-3 w-3" /> المدة
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedBooking?.duration || '-' }}</p>
             </div>
             <div class="space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <Tag class="h-3 w-3" /> التكلفة الإجمالية
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedBooking?.price }} ريال</p>
             </div>
             <div class="space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <ArrowLeftRight class="h-3 w-3" /> المرافقين
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedBooking?.companions }} أشخاص</p>
             </div>
          </div>

          <!-- Description -->
          <div class="space-y-2" v-if="selectedBooking?.description">
             <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest px-2">معلومات إضافية</p>
             <div class="p-5 bg-white border border-[#E6D2B5]/20 rounded-2xl">
                <p class="text-xs text-[#8D6E63] font-bold leading-relaxed">{{ selectedBooking?.description }}</p>
             </div>
          </div>
        </div>

        <div class="px-8 py-5 bg-[#3E2723] flex items-center justify-between">
           <div class="flex items-center gap-2">
              <ClipboardList class="h-4 w-4 text-[#D4AF37]" />
              <p class="text-[10px] text-[#E6D2B5] font-black uppercase tracking-widest">تاريخ الحجز: {{ selectedBooking?.created_at }}</p>
           </div>
           <Button variant="ghost" class="h-8 text-[10px] font-black text-[#D4AF37] hover:bg-white/10 uppercase tracking-widest px-0">تحميل الإيصال</Button>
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
