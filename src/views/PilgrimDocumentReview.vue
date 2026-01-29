<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { documentReviewService } from '@/services/documentReviewService'
import { 
  Search, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  X,
  FileCheck,
  ShieldAlert,
  Eye,
  Users
} from 'lucide-vue-next'
import { getImageUrl } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

const authStore = useAuthStore()
const pilgrims = ref([])
const search = ref('')
const loading = ref(true)

const selectedPilgrim = ref(null)
const isModalOpen = ref(false)
const selectedDocIndex = ref(0)
const zoom = ref(1)
const rotation = ref(0)
const rejectionReason = ref('')
const isRejecting = ref(false)

onMounted(async () => {
  pilgrims.value = await documentReviewService.getPilgrimsForReview(authStore.user)
  loading.value = false
})

const filteredPilgrims = computed(() => {
  return pilgrims.value.filter(p => 
    p.name.includes(search.value) || p.passportNumber.includes(search.value)
  )
})

const openReview = (pilgrim) => {
  selectedPilgrim.value = pilgrim
  selectedDocIndex.value = 0
  zoom.value = 1
  rotation.value = 0
  rejectionReason.value = pilgrim.documents[0]?.rejectionReason || ''
  isRejecting.value = false
  isModalOpen.value = true
}

const currentDoc = computed(() => {
  if (!selectedPilgrim.value) return null
  return selectedPilgrim.value.documents[selectedDocIndex.value]
})

const handleZoom = (delta) => {
  zoom.value = Math.max(0.5, Math.min(3, zoom.value + delta))
}

const handleRotate = () => {
  rotation.value = (rotation.value + 90) % 360
}

const approveDoc = async () => {
  const success = await documentReviewService.updateDocumentStatus(
    selectedPilgrim.value.id,
    currentDoc.value.id,
    'APPROVED'
  )
  if (success) {
    currentDoc.value.status = 'APPROVED'
    // Optional: Auto move to next doc or stay?
    // nextDoc()
  }
}

const rejectDoc = async () => {
  if (!rejectionReason.value) {
    alert('يرجى ذكر سبب الرفض')
    return
  }
  const success = await documentReviewService.updateDocumentStatus(
    selectedPilgrim.value.id,
    currentDoc.value.id,
    'REJECTED',
    rejectionReason.value
  )
  if (success) {
    currentDoc.value.status = 'REJECTED'
    currentDoc.value.rejectionReason = rejectionReason.value
    isRejecting.value = false
  }
}

const nextDoc = () => {
  if (selectedDocIndex.value < selectedPilgrim.value.documents.length - 1) {
    selectedDocIndex.value++
    zoom.value = 1
    rotation.value = 0
    rejectionReason.value = currentDoc.value.rejectionReason || ''
    isRejecting.value = false
  }
}

const prevDoc = () => {
  if (selectedDocIndex.value > 0) {
    selectedDocIndex.value--
    zoom.value = 1
    rotation.value = 0
    rejectionReason.value = currentDoc.value.rejectionReason || ''
    isRejecting.value = false
  }
}

const getStatusBadge = (status) => {
  switch (status) {
    case 'APPROVED': return { color: 'bg-green-100 text-green-700 border-green-200', text: 'مقبول', icon: CheckCircle2 }
    case 'REJECTED': return { color: 'bg-red-100 text-red-700 border-red-200', text: 'مرفوض', icon: XCircle }
    default: return { color: 'bg-amber-100 text-amber-700 border-amber-200', text: 'قيد المراجعة', icon: Clock }
  }
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header Section (Restored Version 1 style) -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <FileCheck class="h-8 w-8 text-[#D4AF37]" />
          مراجعة وثائق الحجاج
        </h1>
        <p class="text-[#8D6E63] mt-2 font-medium">مراجعة وتوثيق جوازات السفر والهويات الخاصة بالحجاج</p>
      </div>

      <div class="relative w-full md:w-80 group">
        <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
        <Input 
          v-model="search"
          placeholder="بحث بجواز السفر أو الاسم..." 
          class="h-12 w-full pr-12 rounded-2xl border-[#E6D2B5]/40 bg-white/50 focus:bg-white focus:ring-[#D4AF37]/20 transition-all font-bold"
        />
      </div>
    </div>

    <!-- Stats Summary (Restored Version 1 style) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div v-for="(stat, idx) in [
        { label: 'إجمالي الحجاج', value: pilgrims.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
        { label: 'بانتظار المراجعة', value: pilgrims.filter(p => p.documents.some(d => d.status === 'PENDING')).length, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
        { label: 'تم الانتهاء', value: pilgrims.filter(p => p.documents.every(d => d.status === 'APPROVED')).length, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' }
      ]" :key="idx" class="bg-white p-6 rounded-[2rem] border border-[#E6D2B5]/30 shadow-sm flex items-center gap-4">
        <div :class="[stat.bg, 'p-4 rounded-2xl']">
          <component :is="stat.icon" :class="[stat.color, 'h-6 w-6']" />
        </div>
        <div>
          <p class="text-[10px] text-[#8D6E63] font-black uppercase tracking-widest">{{ stat.label }}</p>
          <h3 class="text-2xl font-black text-[#3E2723]">{{ stat.value }}</h3>
        </div>
      </div>
    </div>

    <!-- Main Table Card (Restored Version 1 style) -->
    <div class="bg-white rounded-[2.5rem] border border-[#E6D2B5]/30 shadow-xl shadow-[#3E2723]/5 overflow-hidden">
      <Table>
        <TableHeader class="bg-[#FDFCF5]">
          <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
            <TableHead class="text-right font-black text-[#3E2723] h-16">الحاج</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">رقم الجواز</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">الوثائق</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">الحالة</TableHead>
            <TableHead class="text-center font-black text-[#3E2723]">الإجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="pilgrim in filteredPilgrims" :key="pilgrim.id" class="group transition-colors hover:bg-[#FDFCF5]/50 border-b border-[#E6D2B5]/10">
            <TableCell>
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-xl bg-gradient-to-br from-[#E6D2B5] to-[#C3A988] flex items-center justify-center text-[#3E2723] font-black">
                  {{ pilgrim.name.charAt(0) }}
                </div>
                <span class="font-bold text-[#3E2723]">{{ pilgrim.name }}</span>
              </div>
            </TableCell>
            <TableCell>
              <code class="px-2 py-1 bg-slate-100 rounded text-xs font-mono font-bold">{{ pilgrim.passportNumber }}</code>
            </TableCell>
            <TableCell>
              <div class="flex -space-x-2 space-x-reverse">
                <div v-for="doc in pilgrim.documents" :key="doc.id" 
                  class="h-8 w-8 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center text-[10px] font-bold"
                  :title="doc.label"
                >
                  {{ doc.type.charAt(0) }}
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div class="flex items-center gap-2">
                <template v-if="pilgrim.documents.every(d => d.status === 'APPROVED')">
                  <Badge class="bg-green-100 text-green-700 border-green-200">مكتمل</Badge>
                </template>
                <template v-else-if="pilgrim.documents.some(d => d.status === 'REJECTED')">
                  <Badge class="bg-red-100 text-red-700 border-red-200">مرفوض</Badge>
                </template>
                <template v-else>
                  <Badge class="bg-amber-100 text-amber-700 border-amber-200">تحت المراجعة</Badge>
                </template>
              </div>
            </TableCell>
            <TableCell class="text-center">
              <Button @click="openReview(pilgrim)" variant="ghost" class="rounded-xl font-black text-[#D4AF37] hover:bg-[#D4AF37]/10">
                <ExternalLink class="h-4 w-4 ml-2" />
                مراجعة وثائق الحاج
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- ADJUSTED REVIEW MODAL (Smaller & Centered, max-w-500px) -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="max-w-[500px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
            <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center text-[#D4AF37] shadow-lg">
              <FileText class="h-6 w-6" />
            </div>
            <div>
              <DialogTitle class="text-xl font-black text-[#3E2723]">مراجعة المستندات</DialogTitle>
              <p class="text-[12px] text-[#8D6E63] font-bold">{{ selectedPilgrim?.name }}</p>
            </div>
          </div>
          <Button @click="isModalOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
            <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scroll">
          <!-- Document Preview (Zoom & Rotate) -->
          <div class="relative bg-slate-900 rounded-[1.5rem] border-4 border-white shadow-inner aspect-[4/3] overflow-hidden group">
            <div 
              class="h-full w-full flex items-center justify-center transition-transform duration-200"
              :style="{ transform: `scale(${zoom}) rotate(${rotation}deg)` }"
            >
              <img :src="getImageUrl(currentDoc?.url)" class="max-h-full max-w-full object-contain" />
            </div>

            <!-- Overlay Controls -->
            <div class="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 backdrop-blur-md p-2 rounded-xl border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
               <Button @click="handleZoom(0.2)" variant="ghost" size="icon" class="h-8 w-8 text-white hover:bg-white/20">
                 <ZoomIn class="h-4 w-4" />
               </Button>
               <Button @click="handleZoom(-0.2)" variant="ghost" size="icon" class="h-8 w-8 text-white hover:bg-white/20">
                 <ZoomOut class="h-4 w-4" />
               </Button>
               <div class="h-4 w-px bg-white/20 mx-1"></div>
               <Button @click="handleRotate" variant="ghost" size="icon" class="h-8 w-8 text-white hover:bg-white/20">
                 <RotateCcw class="h-4 w-4" />
               </Button>
            </div>

            <!-- Navigation -->
            <button @click="prevDoc" v-if="selectedDocIndex > 0" class="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-1 rounded-full transition-all">
               <ChevronLeft class="h-6 w-6" />
            </button>
            <button @click="nextDoc" v-if="selectedDocIndex < selectedPilgrim?.documents.length - 1" class="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-1 rounded-full transition-all">
               <ChevronRight class="h-6 w-6" />
            </button>
          </div>

          <!-- Document Info -->
          <div class="flex items-center justify-between px-2">
             <div class="flex items-center gap-2">
                <Badge :class="[getStatusBadge(currentDoc?.status).color, 'h-7 px-3 font-bold rounded-lg border-none']">
                   <component :is="getStatusBadge(currentDoc?.status).icon" class="h-3 w-3 ml-1.5" />
                   {{ getStatusBadge(currentDoc?.status).text }}
                </Badge>
                <span class="text-xs font-black text-[#3E2723]">{{ currentDoc?.label }}</span>
             </div>
             <span class="text-[10px] text-[#C3A988] font-black uppercase tracking-tighter">وثيقة {{ selectedDocIndex + 1 }} من {{ selectedPilgrim?.documents.length }}</span>
          </div>

          <div class="h-px bg-[#E6D2B5]/20"></div>

          <!-- Decisions -->
          <div v-if="!isRejecting" class="flex gap-4">
            <Button 
              @click="approveDoc"
              class="flex-1 h-14 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-green-500/10 transition-all active:scale-95"
              :disabled="currentDoc?.status === 'APPROVED'"
            >
              <CheckCircle2 class="h-6 w-6 ml-2" />
              قبول
            </Button>
            <Button 
              @click="isRejecting = true"
              variant="outline"
              class="flex-1 h-14 border-[#E6D2B5] text-[#3E2723] hover:bg-red-50 hover:text-red-700 hover:border-red-200 font-black text-lg rounded-2xl transition-all active:scale-95"
              :disabled="currentDoc?.status === 'REJECTED'"
            >
              <XCircle class="h-6 w-6 ml-2" />
              رفض
            </Button>
          </div>

          <!-- Rejection UI -->
          <div v-if="isRejecting" class="space-y-4 animate-in slide-in-from-bottom-2 text-right">
             <div class="p-6 bg-red-50 border border-red-100 rounded-[1.5rem] space-y-4">
                <Label class="text-[#3E2723] font-black text-sm block">سبب الرفض</Label>
                <Textarea 
                  v-model="rejectionReason"
                  placeholder="اكتب سبب الرفض هنا..." 
                  class="min-h-[100px] border-red-200 focus:border-red-500 rounded-xl resize-none text-right"
                />
                <div class="flex gap-3">
                   <Button @click="rejectDoc" class="flex-1 bg-red-600 hover:bg-red-700 text-white font-black h-12 rounded-xl shadow-lg shadow-red-500/20">تأكيد الرفض</Button>
                   <Button @click="isRejecting = false" variant="ghost" class="px-6 h-12 font-bold text-red-600 hover:bg-red-100 rounded-xl">تراجع</Button>
                </div>
             </div>
          </div>

          <!-- Help Info -->
          <div class="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3 text-right">
             <ShieldAlert class="h-5 w-5 text-blue-500 shrink-0" />
             <p class="text-[11px] text-blue-700 font-medium leading-relaxed">يرجى التأكد من تطابق كافة البيانات المذكورة في الوثيقة مع بيانات الحاج المسجلة في النظام.</p>
          </div>
        </div>

        <div class="px-8 py-4 bg-[#FDFCF5]/50 border-t border-[#E6D2B5]/20 flex items-center justify-center shrink-0">
           <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest opacity-60">نظام نُسك للتدقيق والرقابة v1.0</p>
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
