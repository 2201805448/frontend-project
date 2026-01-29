<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { tripDocumentService } from '@/services/tripDocumentService'
import { bookingService } from '@/services/bookingService'
import { 
  FileText, 
  Download, 
  Calendar, 
  HardDrive, 
  FileBox, 
  Search,
  CheckCircle2,
  Clock,
  Info,
  X,
  FileDigit,
  ShieldCheck
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'

const authStore = useAuthStore()
const documents = ref([])
const search = ref('')
const selectedDoc = ref(null)
const isDetailsOpen = ref(false)

onMounted(async () => {
  if (authStore.user) {
    // 1. Get user's active trip ID from bookings
    const bookings = await bookingService.getBookings(authStore.user.id, false)
    const activeBooking = bookings.find(b => ['CONFIRMED', 'PENDING_EDIT'].includes(b.status))
    
    if (activeBooking) {
      // 2. Load documents for that trip (mocking tripId: 1)
      documents.value = await tripDocumentService.getDocumentsForTrip(1)
    }
  }
})

const filteredDocs = computed(() => {
  return documents.value.filter(doc => 
    doc.title.includes(search.value) || doc.filename.includes(search.value)
  )
})

const handleDownload = async (doc) => {
  try {
    await tripDocumentService.downloadDocument(doc.id)
    // For demo purposes, we show an alert or notification
    alert(`بدء تحميل الملف: ${doc.filename}`)
  } catch (err) {
    alert('حدث خطأ أثناء محاولة تحميل الملف')
  }
}

const openDetails = (doc) => {
  selectedDoc.value = doc
  isDetailsOpen.value = true
}

const getFileIcon = (type) => {
  switch (type) {
    case 'PDF': return 'bg-red-50 text-red-600 border-red-100'
    case 'IMAGE': return 'bg-blue-50 text-blue-600 border-blue-100'
    case 'DOCX': return 'bg-indigo-50 text-indigo-600 border-indigo-100'
    default: return 'bg-slate-50 text-slate-600 border-slate-100'
  }
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <FileBox class="h-8 w-8 text-[#D4AF37]" />
          تحميل مستندات الرحلة
        </h1>
        <p class="text-[#8D6E63] font-medium">المكتبة الرقمية لمستندات وتعليمات رحلتك</p>
      </div>

      <div class="relative w-full md:w-80 group">
        <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
        <Input 
          v-model="search"
          placeholder="بحث في المستندات..." 
          class="h-12 w-full pr-12 rounded-2xl border-[#E6D2B5]/40 bg-white/50 focus:bg-white focus:ring-[#D4AF37]/20 transition-all font-bold"
        />
      </div>
    </div>

    <!-- Security Banner -->
    <div class="p-4 bg-green-50 border border-green-100 rounded-[1.5rem] flex items-center gap-4 shadow-sm">
        <div class="h-10 w-10 bg-green-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-green-200">
            <ShieldCheck class="h-6 w-6" />
        </div>
        <div>
            <p class="text-[12px] font-black text-[#3E2723]">منطقة مستندات آمنة</p>
            <p class="text-[10px] text-green-700 font-bold">هذه الملفات متاحة حصرياً للمشاركين في رحلة SV881 وموظفي العمليات.</p>
        </div>
    </div>

    <div v-if="filteredDocs.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card 
        v-for="doc in filteredDocs" 
        :key="doc.id"
        class="group bg-white/40 backdrop-blur-xl border-[#E6D2B5]/30 hover:border-[#D4AF37]/50 rounded-[2.5rem] shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden flex flex-col"
      >
        <CardContent class="p-6 space-y-5 flex-grow">
          <!-- File Type & Metadata -->
          <div class="flex items-center justify-between">
            <Badge :class="['px-3 py-1 font-black rounded-lg border-none', getFileIcon(doc.type)]">
              {{ doc.type }}
            </Badge>
            <div class="flex items-center gap-1.5 text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">
              <HardDrive class="h-3 w-3" />
              {{ doc.size }}
            </div>
          </div>

          <!-- Title & Description -->
          <div class="space-y-2">
            <h3 class="text-xl font-black text-[#3E2723] group-hover:text-[#D4AF37] transition-colors leading-tight line-clamp-1">
              {{ doc.title }}
            </h3>
            <p class="text-xs text-[#8D6E63] font-medium leading-relaxed line-clamp-2">
              {{ doc.description }}
            </p>
          </div>

          <!-- Dates -->
          <div class="flex items-center gap-2 text-[10px] font-bold text-[#C3A988]">
             <Calendar class="h-3.5 w-3.5" />
             تاريخ النشر: {{ doc.uploadDate }}
          </div>
        </CardContent>

        <div class="p-4 bg-white/60 border-t border-[#E6D2B5]/20 flex gap-2">
           <Button 
             @click="handleDownload(doc)"
             class="flex-1 h-12 bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black rounded-xl shadow-lg transition-all active:scale-95 gap-2"
           >
             <Download class="h-4 w-4" />
             تحميل الملف
           </Button>
           <Button 
             @click="openDetails(doc)"
             variant="outline"
             size="icon"
             class="h-12 w-12 rounded-xl border-[#E6D2B5] text-[#3E2723] hover:bg-[#3E2723]/5 shadow-sm"
           >
             <Info class="h-5 w-5" />
           </Button>
        </div>
      </Card>
    </div>

    <!-- Empty State -->
    <div v-else class="py-20 text-center bg-white/40 backdrop-blur rounded-[3rem] border border-dashed border-[#E6D2B5]">
       <FileDigit class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
       <h3 class="text-xl font-black text-[#3E2723]">لا توجد مستندات بعد</h3>
       <p class="text-[#8D6E63] font-bold mt-2">سيقوم مدير النظام برفع الملفات الهامة لرحلتك قريباً</p>
    </div>

    <!-- Small Centered Details Modal -->
    <Dialog :open="isDetailsOpen" @update:open="isDetailsOpen = $event">
      <DialogContent class="max-w-[450px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
             <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center text-[#D4AF37] shadow-lg">
                <FileText class="h-6 w-6" />
             </div>
             <div>
                <DialogTitle class="text-xl font-black text-[#3E2723]">معلومات المستند</DialogTitle>
                <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest mt-0.5">{{ selectedDoc?.type }} FILE</p>
             </div>
          </div>
          <Button @click="isDetailsOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
             <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
          <div class="text-center space-y-3">
             <h3 class="text-2xl font-black text-[#3E2723] leading-tight">{{ selectedDoc?.title }}</h3>
             <Badge variant="outline" class="border-[#D4AF37]/30 text-[#3E2723] font-black">{{ selectedDoc?.filename }}</Badge>
          </div>

          <Separator class="bg-[#E6D2B5]/20" />

          <div class="grid grid-cols-2 gap-4">
             <div class="p-4 bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/20 space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">حجم الملف</p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedDoc?.size }}</p>
             </div>
             <div class="p-4 bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/20 space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ الرفع</p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedDoc?.uploadDate }}</p>
             </div>
          </div>

          <div class="space-y-2">
             <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest px-2">وصف الملف</p>
             <div class="p-5 bg-white border border-[#E6D2B5]/20 rounded-2xl">
                <p class="text-sm text-[#8D6E63] font-bold leading-relaxed">{{ selectedDoc?.description }}</p>
             </div>
          </div>
        </div>

        <div class="px-8 py-5 bg-[#3E2723] flex items-center justify-between shadow-2xl">
           <div class="flex items-center gap-2">
              <CheckCircle2 class="h-4 w-4 text-[#D4AF37]" />
              <p class="text-[10px] text-[#E6D2B5] font-black uppercase tracking-widest">مستند معتمد</p>
           </div>
           <Button @click="handleDownload(selectedDoc)" class="h-10 bg-[#D4AF37] hover:bg-[#B59124] text-white font-black rounded-lg px-6 gap-2">
              <Download class="h-4 w-4" />
              تحميل الآن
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
