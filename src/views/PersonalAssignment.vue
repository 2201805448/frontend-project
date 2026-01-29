<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { housingService } from '@/services/housingService'
import { 
  Building2, 
  Users, 
  MapPin, 
  Calendar, 
  Bed, 
  DoorClosed,
  Info,
  ArrowRightLeft,
  LayoutGrid
} from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const authStore = useAuthStore()
const assignment = ref(null)
const loading = ref(true)

onMounted(async () => {
  if (authStore.user) {
    assignment.value = await housingService.getPersonalRoomAssignment(authStore.user.id)
  }
  loading.value = false
})
</script>

<template>
  <div class="p-8 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
    <!-- Header -->
    <div class="space-y-1">
      <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
        <LayoutGrid class="h-8 w-8 text-[#D4AF37]" />
        بيانات التسكين المخصصة
      </h1>
      <p class="text-[#8D6E63] font-medium">معلومات الغرفة والمجموعة المخصصة لك بالتفصيل</p>
    </div>

    <div v-if="!loading && assignment" class="max-w-4xl mx-auto space-y-8">
      <!-- Primary Core Info Card (Room & Group) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Room Number Highlight -->
        <Card class="bg-gradient-to-br from-[#3E2723] to-[#5D4037] border-none rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
          <div class="absolute -right-10 -top-10 h-40 w-40 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-all duration-700"></div>
          <CardHeader class="pb-2 relative z-10">
            <div class="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center mb-2">
              <DoorClosed class="h-6 w-6 text-[#D4AF37]" />
            </div>
            <CardTitle class="text-[12px] font-black text-[#C3A988] uppercase tracking-widest">رقم الغرفة المخصص</CardTitle>
          </CardHeader>
          <CardContent class="relative z-10">
            <h2 class="text-6xl font-black text-white tracking-tighter">{{ assignment.roomNumber }}</h2>
            <p class="text-[11px] text-[#E6D2B5] mt-4 font-bold flex items-center gap-2">
              <Info class="h-3 w-3 text-[#D4AF37]" />
              يُرجى التوجه لموظف الاستقبال عند الوصول لاستلام المفتاح
            </p>
          </CardContent>
        </Card>

        <!-- Group Association Highlight -->
        <Card class="bg-white border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl relative overflow-hidden group">
          <CardHeader class="pb-2">
            <div class="h-12 w-12 rounded-2xl bg-[#3E2723]/5 flex items-center justify-center mb-2">
              <Users class="h-6 w-6 text-[#D4AF37]" />
            </div>
            <CardTitle class="text-[12px] font-black text-[#C3A988] uppercase tracking-widest">المجموعة الملحق بها</CardTitle>
          </CardHeader>
          <CardContent>
            <h2 class="text-3xl font-black text-[#3E2723] mb-1">{{ assignment.groupName }}</h2>
            <Badge variant="outline" class="border-[#D4AF37]/30 text-[#D4AF37] font-black px-3 py-1 rounded-lg">
              المعرف: {{ assignment.groupNumber }}
            </Badge>
            <p class="text-[11px] text-[#8D6E63] mt-6 font-bold flex items-center gap-2">
              <LayoutGrid class="h-3 w-3 text-[#D4AF37]" />
              تواصل مع مشرف المجموعة لأي استفسارات إضافية
            </p>
          </CardContent>
        </Card>
      </div>

      <!-- Accommodation Timeline/History -->
      <div class="space-y-6">
        <h3 class="text-xl font-black text-[#3E2723] flex items-center gap-2 px-2">
          <Calendar class="h-5 w-5 text-[#D4AF37]" />
          الخطة الزمنية للإقامة
        </h3>
        
        <div class="space-y-4">
          <div v-for="(hotel, idx) in assignment.accommodations" :key="idx" 
               class="bg-white/60 backdrop-blur border border-[#E6D2B5]/30 rounded-[2rem] p-8 flex flex-col md:flex-row md:items-center justify-between gap-8 hover:bg-white hover:shadow-lg transition-all duration-500">
            
            <div class="flex items-start gap-4 flex-1">
               <div class="h-14 w-14 rounded-2xl bg-[#FDFCF5] border border-[#E6D2B5]/20 flex items-center justify-center shrink-0">
                  <Building2 class="h-8 w-8 text-[#D4AF37]" />
               </div>
               <div class="space-y-1">
                  <h4 class="text-xl font-black text-[#3E2723]">{{ hotel.hotelName }}</h4>
                  <div class="flex items-center gap-2 text-xs text-[#8D6E63] font-bold">
                    <MapPin class="h-3 w-3 text-[#D4AF37]" />
                    {{ hotel.city }}
                  </div>
                  <div class="flex items-center gap-2 text-[10px] text-[#C3A988] font-black mt-2">
                    <Bed class="h-3 w-3" /> {{ hotel.roomType }}
                  </div>
               </div>
            </div>

            <div class="flex items-center gap-6 bg-[#FDFCF5] p-6 rounded-2xl border border-[#E6D2B5]/10 shrink-0">
               <div class="space-y-0.5">
                  <p class="text-[9px] font-black text-[#C3A988] uppercase tracking-tighter leading-none mb-1 text-center">الدخول</p>
                  <p class="text-sm font-black text-[#3E2723] text-center">{{ hotel.checkIn }}</p>
               </div>
               <ArrowRightLeft class="h-4 w-4 text-[#D4AF37]/30" />
               <div class="space-y-0.5">
                  <p class="text-[9px] font-black text-[#C3A988] uppercase tracking-tighter leading-none mb-1 text-center">المغادرة</p>
                  <p class="text-sm font-black text-[#3E2723] text-center">{{ hotel.checkOut }}</p>
               </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Support Notice -->
      <div class="p-6 bg-amber-50 rounded-[2rem] border border-amber-100/50 flex items-start gap-4">
         <div class="h-10 w-10 bg-amber-100 rounded-xl flex items-center justify-center shrink-0">
            <Info class="h-5 w-5 text-amber-600" />
         </div>
         <div class="space-y-1">
            <h5 class="text-sm font-black text-amber-900">ملاحظة هامة حول التسكين</h5>
            <p class="text-[11px] text-amber-700 font-bold leading-relaxed">
               بيانات التسكين الموضحة أعلاه نهائية ومعتمدة من قبل إدارة العمليات. في حال وجود أي ملاحظات طبية خاصة أو ضرورة لتغيير نوع الغرفة، يرجى التواصل مع مركز الدعم الفني أو مشرف المحطة مباشرة.
            </p>
         </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="py-20 text-center bg-white/40 backdrop-blur rounded-[3rem] border border-dashed border-[#E6D2B5]">
       <DoorClosed class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
       <h3 class="text-xl font-black text-[#3E2723]">لم يتم تخصيص الغرفة بعد</h3>
       <p class="text-[#8D6E63] font-bold mt-2">سيتم إخطارك فور صدور بيانات التسكين والمجموعة الخاصة بك</p>
    </div>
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
