<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { feedbackService } from '@/services/feedbackService'
import { 
  MessageSquare, 
  Search, 
  Filter, 
  Clock, 
  Bus, 
  Building2, 
  Settings2, 
  CheckCircle2, 
  AlertCircle,
  MoreVertical,
  X,
  User,
  Calendar,
  ChevronRight,
  TrendingUp,
  MailOpen
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { Separator } from '@/components/ui/separator'

const authStore = useAuthStore()
const feedbacks = ref([])
const loading = ref(true)
const search = ref('')
const categoryFilter = ref('ALL')
const statusFilter = ref('ALL')

const selectedFeedback = ref(null)
const isModalOpen = ref(false)

onMounted(async () => {
    feedbacks.value = await feedbackService.getFeedbacks(authStore.user)
    loading.value = false
})

const filteredFeedbacks = computed(() => {
    return feedbacks.value.filter(f => {
        const matchesSearch = f.pilgrimName.toLowerCase().includes(search.value.toLowerCase()) || 
                             f.content.toLowerCase().includes(search.value.toLowerCase())
        const matchesCategory = categoryFilter.value === 'ALL' || f.category === categoryFilter.value
        const matchesStatus = statusFilter.value === 'ALL' || f.status === statusFilter.value
        return matchesSearch && matchesCategory && matchesStatus
    })
})

const openDetails = (feedback) => {
    selectedFeedback.value = feedback
    isModalOpen.value = true
}

const updateStatus = async (feedbackId, newStatus) => {
    const success = await feedbackService.updateFeedbackStatus(feedbackId, newStatus)
    if (success) {
        // Update local state
        const index = feedbacks.value.findIndex(f => f.id === feedbackId)
        if (index !== -1) feedbacks.value[index].status = newStatus
    }
}

const getCategoryConfig = (category) => {
    switch (category) {
        case 'TRANSPORT': return { label: 'المواصلات', icon: Bus, color: 'bg-blue-50 text-blue-600 border-blue-100' }
        case 'ACCOMMODATION': return { label: 'السكن', icon: Building2, color: 'bg-amber-50 text-amber-600 border-amber-100' }
        case 'GENERAL': return { label: 'عام', icon: MailOpen, color: 'bg-slate-50 text-slate-600 border-slate-100' }
        default: return { label: category, icon: MessageSquare, color: 'bg-slate-50 text-slate-600 border-slate-100' }
    }
}

const getStatusConfig = (status) => {
    switch (status) {
        case 'NEW': return { label: 'جديد', color: 'bg-red-100 text-red-700 border-red-200' }
        case 'IN_PROGRESS': return { label: 'قيد المعالجة', color: 'bg-blue-100 text-blue-700 border-blue-200' }
        case 'RESOLVED': return { label: 'تم الحل', color: 'bg-green-100 text-green-700 border-green-200' }
        default: return { label: status, color: 'bg-slate-100 text-slate-700 border-slate-200' }
    }
}

const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <MessageSquare class="h-8 w-8 text-[#D4AF37]" />
          ملاحظات ومقترحات المعتمرين
        </h1>
        <p class="text-[#8D6E63] font-medium">متابعة تجربة المعتمرين ومعالجة ملاحظاتهم لتحسين الخدمات</p>
      </div>

      <div class="flex items-center gap-3">
         <Badge class="h-10 px-5 rounded-xl border-[#E6D2B5] text-[#3E2723] font-black bg-white/40 backdrop-blur-sm">
           إجمالي الملاحظات: {{ feedbacks.length }}
         </Badge>
         <Badge variant="outline" class="h-10 px-5 rounded-xl border-red-200 text-red-600 font-black bg-red-50">
           لم ينظر فيها: {{ feedbacks.filter(f => f.status === 'NEW').length }}
         </Badge>
      </div>
    </div>

    <!-- Filters & Search -->
    <div class="flex flex-col lg:flex-row gap-4">
      <div class="relative flex-grow group">
        <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
        <Input 
          v-model="search"
          placeholder="بحث بالاسم أو محتوى الملاحظة..." 
          class="h-14 w-full pr-12 rounded-2xl border-[#E6D2B5]/40 bg-white shadow-sm focus:ring-[#D4AF37]/20 transition-all font-bold"
        />
      </div>
      
      <div class="flex flex-wrap items-center gap-3">
        <Select v-model="categoryFilter">
          <SelectTrigger class="h-14 w-44 rounded-2xl border-[#E6D2B5]/40 bg-white">
            <SelectValue placeholder="التصنيف" />
          </SelectTrigger>
          <SelectContent class="rounded-xl border-[#E6D2B5]/20">
            <SelectItem value="ALL">جميع التصنيفات</SelectItem>
            <SelectItem value="TRANSPORT">المواصلات</SelectItem>
            <SelectItem value="ACCOMMODATION">السكن</SelectItem>
            <SelectItem value="GENERAL">عام</SelectItem>
          </SelectContent>
        </Select>

        <Select v-model="statusFilter">
          <SelectTrigger class="h-14 w-44 rounded-2xl border-[#E6D2B5]/40 bg-white">
            <SelectValue placeholder="الحالة" />
          </SelectTrigger>
          <SelectContent class="rounded-xl border-[#E6D2B5]/20">
            <SelectItem value="ALL">جميع الحالات</SelectItem>
            <SelectItem value="NEW">جديد</SelectItem>
            <SelectItem value="IN_PROGRESS">قيد المعالجة</SelectItem>
            <SelectItem value="RESOLVED">تم الحل</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <!-- Main Content Table -->
    <div class="bg-white rounded-[2.5rem] border border-[#E6D2B5]/30 shadow-xl shadow-[#3E2723]/5 overflow-hidden">
      <Table>
        <TableHeader class="bg-[#FDFCF5]">
          <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
            <TableHead class="text-right font-black text-[#3E2723] h-16 pr-8">المعتمر</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">الملاحظة</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">التصنيف</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">الحالة</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">التاريخ</TableHead>
            <TableHead class="text-center font-black text-[#3E2723] pl-8">الإجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="f in filteredFeedbacks" :key="f.id" class="group transition-colors hover:bg-[#FDFCF5]/50 border-b border-[#E6D2B5]/10">
            <TableCell class="pr-8">
              <div class="flex items-center gap-3">
                <div class="h-9 w-9 rounded-lg bg-[#3E2723]/5 flex items-center justify-center text-[#3E2723] font-black text-sm">
                   {{ f.pilgrimName.charAt(0) }}
                </div>
                <span class="font-bold text-[#3E2723]">{{ f.pilgrimName }}</span>
              </div>
            </TableCell>
            <TableCell>
              <p class="text-sm text-[#8D6E63] font-medium line-clamp-1 max-w-[300px]">{{ f.content }}</p>
            </TableCell>
            <TableCell>
               <div :class="[getCategoryConfig(f.category).color, 'inline-flex items-center gap-2 px-3 py-1 rounded-lg font-black text-[10px]']">
                  <component :is="getCategoryConfig(f.category).icon" class="h-3 w-3" />
                  {{ getCategoryConfig(f.category).label }}
               </div>
            </TableCell>
            <TableCell>
               <Badge :class="[getStatusConfig(f.status).color, 'font-black rounded-lg border-none px-3 py-1 text-[10px]']">
                  {{ getStatusConfig(f.status).label }}
               </Badge>
            </TableCell>
            <TableCell>
               <div class="flex flex-col text-[10px] text-[#C3A988] font-bold">
                  {{ formatDate(f.submittedAt) }}
               </div>
            </TableCell>
            <TableCell class="text-center pl-8">
               <div class="flex items-center justify-center gap-2">
                  <Button @click="openDetails(f)" variant="ghost" class="h-9 px-4 rounded-xl font-black text-[#D4AF37] hover:bg-[#D4AF37]/10">
                     معاينة
                  </Button>
               </div>
            </TableCell>
          </TableRow>
          
          <TableRow v-if="filteredFeedbacks.length === 0">
             <TableCell colspan="6" class="h-64 text-center">
                <div class="flex flex-col items-center justify-center space-y-3 opacity-40">
                   <MessageSquare class="h-12 w-12 text-[#E6D2B5]" />
                   <p class="font-black text-[#8D6E63]">لا توجد ملاحظات مطابقة لمعايير البحث</p>
                </div>
             </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- Small Centered Modal for Feedback Details -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="max-w-[450px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
             <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center text-[#D4AF37] shadow-lg">
                <MailOpen class="h-6 w-6" />
             </div>
             <div>
                <DialogTitle class="text-xl font-black text-[#3E2723]">تفاصيل الملاحظة</DialogTitle>
                <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest mt-0.5">وارد من: {{ selectedFeedback?.pilgrimName }}</p>
             </div>
          </div>
          <Button @click="isModalOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
             <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
          <div class="flex items-center justify-between">
             <div :class="[getCategoryConfig(selectedFeedback?.category).color, 'flex items-center gap-2 px-3 py-1.5 rounded-xl font-black text-xs']">
                <component :is="getCategoryConfig(selectedFeedback?.category).icon" class="h-4 w-4" />
                {{ getCategoryConfig(selectedFeedback?.category).label }}
             </div>
             <div class="flex items-center gap-2 text-xs text-[#C3A988] font-bold">
                <Clock class="h-4 w-4" />
                {{ selectedFeedback ? formatDate(selectedFeedback.submittedAt) : '' }}
             </div>
          </div>

          <div class="p-6 bg-white border border-[#E6D2B5]/20 rounded-[2rem] shadow-sm relative overflow-hidden">
             <div class="absolute top-0 right-0 w-1.5 h-full bg-[#D4AF37]"></div>
             <p class="text-sm text-[#3E2723] font-medium leading-relaxed">{{ selectedFeedback?.content }}</p>
          </div>

          <Separator class="bg-[#E6D2B5]/20" />

          <!-- Action Status Manager -->
          <div class="space-y-3 text-right">
             <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest px-2">تحديث حالة المعالجة</p>
             <div class="grid grid-cols-3 gap-2">
                <Button 
                  @click="updateStatus(selectedFeedback?.id, 'NEW')"
                  :variant="selectedFeedback?.status === 'NEW' ? 'default' : 'outline'"
                  class="rounded-xl h-10 font-bold text-[10px]"
                  :class="selectedFeedback?.status === 'NEW' ? 'bg-red-600 hover:bg-red-700' : 'border-red-100 text-red-600 hover:bg-red-50'"
                >جديد</Button>
                <Button 
                  @click="updateStatus(selectedFeedback?.id, 'IN_PROGRESS')"
                  :variant="selectedFeedback?.status === 'IN_PROGRESS' ? 'default' : 'outline'"
                  class="rounded-xl h-10 font-bold text-[10px]"
                  :class="selectedFeedback?.status === 'IN_PROGRESS' ? 'bg-blue-600 hover:bg-blue-700' : 'border-blue-100 text-blue-600 hover:bg-blue-50'"
                >قيد المعالجة</Button>
                <Button 
                  @click="updateStatus(selectedFeedback?.id, 'RESOLVED')"
                  :variant="selectedFeedback?.status === 'RESOLVED' ? 'default' : 'outline'"
                  class="rounded-xl h-10 font-bold text-[10px]"
                  :class="selectedFeedback?.status === 'RESOLVED' ? 'bg-green-600 hover:bg-green-700' : 'border-green-100 text-green-600 hover:bg-green-50'"
                >تم الحل</Button>
             </div>
          </div>
        </div>

        <div class="px-8 py-5 bg-[#3E2723] flex items-center justify-between">
            <div class="flex items-center gap-2">
                <Badge variant="outline" class="border-[#D4AF37]/30 text-[#D4AF37] font-bold text-[9px] px-2 py-0">رقم الرحلة: 1</Badge>
                <p class="text-[10px] text-[#E6D2B5] font-black uppercase tracking-widest">متابعة بواسطة: {{ authStore.user?.full_name }}</p>
            </div>
            <Button variant="ghost" class="h-8 text-[10px] font-black text-[#D4AF37] hover:bg-white/10 uppercase tracking-widest px-0">إضافة رد داخلي</Button>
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
