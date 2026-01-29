<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { housingService } from '@/services/housingService'
import { 
  Building2, 
  MapPin, 
  Calendar, 
  Bed, 
  Info, 
  ExternalLink, 
  X,
  Hotel,
  Navigation,
  ArrowRightLeft,
  ChevronRight
} from 'lucide-vue-next'
import { getImageUrl } from '@/lib/utils'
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
const accommodations = ref([])
const selectedHotel = ref(null)
const isModalOpen = ref(false)

onMounted(async () => {
    if (authStore.user) {
        accommodations.value = await housingService.getPilgrimAccommodation(authStore.user.id)
    }
})

const openDetails = (hotel) => {
    selectedHotel.value = hotel
    isModalOpen.value = true
}

const openMap = (url) => {
    window.open(url, '_blank')
}
</script>

<template>
  <div class="p-8 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <Building2 class="h-8 w-8 text-[#D4AF37]" />
          تفاصيل الإقامة (Housing)
        </h1>
        <p class="text-[#8D6E63] font-medium">معلومات وترتيبات السكن الخاص بك في المدن المقدسة</p>
      </div>

      <Badge variant="outline" class="h-12 px-6 rounded-2xl border-[#E6D2B5] text-[#3E2723] font-black bg-white/40 backdrop-blur-sm">
        إجمالي الفنادق: {{ accommodations.length }}
      </Badge>
    </div>

    <!-- Accommodations Grid -->
    <div v-if="accommodations.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Card v-for="hotel in accommodations" :key="hotel.id" 
            class="group bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl overflow-hidden hover:shadow-[0_30px_60px_rgba(62,39,35,0.08)] transition-all duration-500 flex flex-col">
        
        <!-- Hotel Image Thumbnail -->
        <div class="relative h-48 overflow-hidden">
            <img :src="getImageUrl(hotel.image)" :alt="hotel.hotelName" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            <div class="absolute bottom-6 right-6">
                <Badge class="bg-[#D4AF37] text-white border-none font-black px-4 py-1.5 rounded-full shadow-lg">
                    {{ hotel.city }}
                </Badge>
            </div>
        </div>

        <CardContent class="p-8 flex-grow space-y-6">
            <div class="space-y-2">
                <h2 class="text-2xl font-black text-[#3E2723] group-hover:text-[#D4AF37] transition-colors leading-tight">
                    {{ hotel.hotelName }}
                </h2>
                <div class="flex items-center gap-2 text-sm text-[#8D6E63] font-bold">
                    <MapPin class="h-4 w-4 text-[#D4AF37]" />
                    {{ hotel.city }}
                </div>
            </div>

            <!-- Stay Info Grid -->
            <div class="grid grid-cols-2 gap-4">
                <div class="p-4 bg-white/60 rounded-2xl border border-[#E6D2B5]/20 flex flex-col gap-1">
                    <span class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest">نوع الغرفة</span>
                    <span class="text-sm font-black text-[#3E2723] flex items-center gap-2">
                        <Bed class="h-4 w-4 text-[#D4AF37]" />
                        {{ hotel.roomType }}
                    </span>
                </div>
                <div @click="openMap(hotel.mapUrl)" class="p-4 bg-[#3E2723]/5 rounded-2xl border border-[#D4AF37]/10 flex flex-col gap-1 cursor-pointer hover:bg-[#3E2723]/10 transition-colors">
                    <span class="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">الموقع على الخريطة</span>
                    <span class="text-sm font-black text-[#3E2723] flex items-center gap-2">
                        <Navigation class="h-4 w-4 text-[#D4AF37]" />
                        عرض الاتجاهات
                    </span>
                </div>
            </div>

            <!-- Duration Info -->
            <div class="flex items-center justify-between p-5 bg-gradient-to-l from-[#3E2723]/5 to-transparent rounded-[1.5rem] border border-[#E6D2B5]/20">
                <div class="space-y-1">
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ الوصول</p>
                    <p class="text-sm font-black text-[#3E2723]">{{ hotel.checkIn }}</p>
                </div>
                <ArrowRightLeft class="h-5 w-5 text-[#D4AF37]/40" />
                <div class="space-y-1 text-left">
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ المغادرة</p>
                    <p class="text-sm font-black text-[#3E2723]">{{ hotel.checkOut }}</p>
                </div>
            </div>

            <!-- Action Button -->
            <Button @click="openDetails(hotel)" class="w-full h-12 bg-white border border-[#E6D2B5] text-[#3E2723] hover:bg-[#3E2723] hover:text-[#E6D2B5] font-black rounded-xl transition-all shadow-sm flex items-center justify-center gap-2">
                <Info class="h-4 w-4" />
                تفاصيل إضافية عن الفندق
            </Button>
        </CardContent>
      </Card>
    </div>

    <div v-else class="py-20 text-center bg-white/40 backdrop-blur rounded-[3rem] border border-dashed border-[#E6D2B5]">
        <Hotel class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
        <h3 class="text-xl font-black text-[#3E2723]">لا يوجد سكن مخصص حالياً</h3>
        <p class="text-[#8D6E63] font-bold mt-2">سيتم إدراج تفاصيل الفنادق فور تخصيصها لمجموعتك من قبل الإدارة</p>
    </div>

    <!-- Small Centered Hotel Details Modal -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="max-w-[450px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
             <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center text-[#D4AF37] shadow-lg">
                <Hotel class="h-6 w-6" />
             </div>
             <div>
                <DialogTitle class="text-xl font-black text-[#3E2723]">تفاصيل الفندق</DialogTitle>
                <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest mt-0.5">{{ selectedHotel?.city }}</p>
             </div>
          </div>
          <Button @click="isModalOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
             <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
          <div class="space-y-4">
             <div class="aspect-video rounded-[1.5rem] overflow-hidden border-4 border-white shadow-xl">
                 <img :src="getImageUrl(selectedHotel?.image)" class="w-full h-full object-cover" />
             </div>
             <div class="text-center space-y-1">
                <h3 class="text-2xl font-black text-[#3E2723] leading-tight">{{ selectedHotel?.hotelName }}</h3>
                <p class="text-xs text-[#8D6E63] font-bold">{{ selectedHotel?.city }} - المنطقة المركزية</p>
             </div>
          </div>

          <Separator class="bg-[#E6D2B5]/20" />

          <div class="space-y-4">
             <div class="space-y-2 text-right">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest px-2">نبذة عن الفندق والخدمات</p>
                <div class="p-5 bg-white border border-[#E6D2B5]/20 rounded-2xl relative">
                   <p class="text-xs text-[#8D6E63] font-bold leading-relaxed">{{ selectedHotel?.details }}</p>
                </div>
             </div>

             <div class="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 text-right">
                <Info class="h-5 w-5 text-amber-500 shrink-0" />
                <p class="text-[10px] text-amber-800 font-bold leading-relaxed italic">يُرجى إبراز بطاقة نُسك الخاصة بك عند تسجيل الوصول لتسهيل العملية من قبل موظفي الاستقبال.</p>
             </div>
          </div>
        </div>

        <div class="px-8 py-5 bg-[#3E2723] flex items-center justify-between">
            <div class="flex items-center gap-2">
                <Badge class="h-6 px-3 bg-[#D4AF37] text-white border-none font-black text-[9px] rounded-lg shadow-md">شامل الوجبات</Badge>
                <Badge class="h-6 px-3 bg-white/20 text-white border-none font-bold text-[9px] rounded-lg">إقامة 5 نجوم</Badge>
            </div>
            <Button @click="openMap(selectedHotel?.mapUrl)" variant="ghost" class="h-8 text-[10px] font-black text-[#D4AF37] hover:bg-white/10 uppercase tracking-widest px-0">
                <ExternalLink class="h-3 w-3 ml-2" /> خرائط جوجل
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }
.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-4 { animation-name: slide-in-from-bottom; }
</style>
