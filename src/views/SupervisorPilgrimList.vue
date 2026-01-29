<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { groupService } from '@/services/groupService'
import { 
  Users, 
  Search, 
  Phone, 
  Mail, 
  Globe, 
  User, 
  Eye, 
  X,
  CreditCard,
  Building2,
  Calendar,
  MessageCircle,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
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
import { Separator } from '@/components/ui/separator'

const authStore = useAuthStore()
const pilgrims = ref([])
const search = ref('')
const loading = ref(true)

const selectedPilgrim = ref(null)
const isModalOpen = ref(false)

onMounted(async () => {
    try {
        let rawData = [];
        // Conditional Fetching based on Role
        if (authStore.isAdmin) {
             console.log('Admin View: Fetching Global Pilgrim List...');
             rawData = await groupService.getAllPilgrims();
        } else {
             console.log('Supervisor View: Fetching My Pilgrims...');
             rawData = await groupService.getMyPilgrims();
        }
        
        // Normalize Data Pattern
        const processedPilgrims = (rawData || []).map(p => {
             // Handle flattened or nested structures
             const user = p.user || p;
             const group = p.group || {};
             
             return {
                 id: p.id || user.id,
                 name: p.full_name || p.name || user.full_name || user.name || '---',
                 nationality: p.nationality || user.nationality || '---',
                 passport: p.passport_number || p.passport || user.passport_number || '---',
                 groupName: p.group_name || group.name || group.group_code || '---',
                 tripName: p.trip_name || group.trip_name || '---',
                 phone: p.mobile || p.phone || user.phone || '---',
                 status: (p.status || user.status || 'ON_BOARD').toUpperCase(),
                 groupId: p.group_id || group.id
             }
        })

        // Deduplicate Logic: Use a Map to ensure unique IDs
        const uniqueMap = new Map();
        processedPilgrims.forEach(item => {
            if (item.id && !uniqueMap.has(item.id)) {
                uniqueMap.set(item.id, item);
            }
        });
        
        pilgrims.value = Array.from(uniqueMap.values());

    } catch(e) {
        console.error('Failed to load My Pilgrims:', e)
        pilgrims.value = []
    } finally {
        loading.value = false
    }
})

const filteredPilgrims = computed(() => {
    const q = search.value.toLowerCase()
    return pilgrims.value.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.passport.toLowerCase().includes(q) ||
        p.groupName.toLowerCase().includes(q)
    )
})

const openDetails = (pilgrim) => {
    selectedPilgrim.value = pilgrim
    isModalOpen.value = true
}

const getStatusBadge = (status) => {
    switch (status) {
        case 'ON_BOARD': return { label: 'موجود', color: 'bg-green-100 text-green-700 border-green-200' }
        case 'PENDING': return { label: 'قيد الانتظار', color: 'bg-amber-100 text-amber-700 border-amber-200' }
        default: return { label: 'غير معروف', color: 'bg-slate-100 text-slate-700 border-slate-200' }
    }
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 font-sans" dir="rtl">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <Users class="h-8 w-8 text-[#D4AF37]" />
          دليل المعتمرين
        </h1>
        <p class="text-[#8D6E63] font-medium">إدارة ومتابعة بيانات المعتمرين التابعين لمجموعاتك</p>
      </div>

      <div class="relative w-full md:w-96 group">
        <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
        <Input 
          v-model="search"
          placeholder="بحث بالاسم، رقم الجواز، أو المجموعة..." 
          class="h-14 w-full pr-12 rounded-2xl border-[#E6D2B5]/40 bg-white/50 focus:bg-white focus:ring-[#D4AF37]/20 transition-all font-bold text-sm"
        />
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="bg-white p-6 rounded-[2rem] border border-[#E6D2B5]/30 shadow-sm flex items-center gap-4">
            <div class="h-12 w-12 rounded-xl bg-[#3E2723]/5 flex items-center justify-center">
                <Users class="h-6 w-6 text-[#3E2723]" />
            </div>
            <div>
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest leading-none mb-1">إجمالي المعتمرين</p>
                <h3 class="text-2xl font-black text-[#3E2723]">{{ pilgrims.length }}</h3>
            </div>
        </div>
        <div class="bg-white p-6 rounded-[2rem] border border-[#E6D2B5]/30 shadow-sm flex items-center gap-4">
            <div class="h-12 w-12 rounded-xl bg-green-50 flex items-center justify-center">
                <CheckCircle2 class="h-6 w-6 text-green-600" />
            </div>
            <div>
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest leading-none mb-1">المتواجدون حالياً</p>
                <h3 class="text-2xl font-black text-[#3E2723]">{{ pilgrims.filter(p => p.status === 'ON_BOARD').length }}</h3>
            </div>
        </div>
        <div class="bg-white p-6 rounded-[2rem] border border-[#E6D2B5]/30 shadow-sm flex items-center gap-4 border-r-4 border-r-[#D4AF37]">
            <div class="h-12 w-12 rounded-xl bg-amber-50 flex items-center justify-center">
                <Building2 class="h-6 w-6 text-[#D4AF37]" />
            </div>
            <div>
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest leading-none mb-1">المجموعات النشطة</p>
                <h3 class="text-2xl font-black text-[#3E2723]">{{ [...new Set(pilgrims.map(p => p.groupId))].length }}</h3>
            </div>
        </div>
    </div>

    <!-- Table View -->
    <div class="bg-white rounded-[2.5rem] border border-[#E6D2B5]/30 shadow-xl shadow-[#3E2723]/5 overflow-hidden transition-all duration-500">
      <Table>
        <TableHeader class="bg-[#FDFCF5]">
          <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
            <TableHead class="text-right font-black text-[#3E2723] h-16 pr-8">المعتمر</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">رقم الجواز</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">المجموعة</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">التواصل</TableHead>
            <TableHead class="text-right font-black text-[#3E2723]">الحالة</TableHead>
            <TableHead class="text-center font-black text-[#3E2723] pl-8">الإجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="pilgrim in filteredPilgrims" :key="pilgrim.id" class="group transition-colors hover:bg-[#FDFCF5]/50 border-b border-[#E6D2B5]/10">
            <TableCell class="pr-8">
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-xl overflow-hidden bg-gradient-to-br from-[#E6D2B5] to-[#C3A988] flex items-center justify-center text-[#3E2723] font-black border border-[#E6D2B5]/30 shadow-sm">
                  <img v-if="pilgrim.photo" :src="getImageUrl(pilgrim.photo)" class="h-full w-full object-cover" />
                  <span v-else>{{ pilgrim.name.charAt(0) }}</span>
                </div>
                <div class="flex flex-col">
                  <span class="font-bold text-[#3E2723]">{{ pilgrim.name }}</span>
                  <span class="text-[10px] text-[#8D6E63] font-medium">{{ pilgrim.nationality }}</span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <code class="px-2 py-1 bg-slate-100 rounded text-xs font-mono font-bold text-[#3E2723]">
                {{ pilgrim.passport }}
              </code>
            </TableCell>
            <TableCell>
              <div class="flex flex-col">
                <span class="text-sm font-black text-[#3E2723]">{{ pilgrim.groupName }}</span>
                <span class="text-[10px] text-[#C3A988] font-bold">{{ pilgrim.tripName }}</span>
              </div>
            </TableCell>
            <TableCell>
              <div class="flex items-center gap-2">
                 <Button variant="ghost" size="icon" class="h-8 w-8 rounded-lg text-green-600 hover:bg-green-50">
                    <Phone class="h-4 w-4" />
                 </Button>
                 <Button variant="ghost" size="icon" class="h-8 w-8 rounded-lg text-blue-600 hover:bg-blue-50">
                    <MessageCircle class="h-4 w-4" />
                 </Button>
              </div>
            </TableCell>
            <TableCell>
               <Badge :class="[getStatusBadge(pilgrim.status).color, 'font-black rounded-lg border-none px-3 py-1']">
                 {{ getStatusBadge(pilgrim.status).label }}
               </Badge>
            </TableCell>
            <TableCell class="text-center pl-8">
              <Button @click="openDetails(pilgrim)" variant="ghost" class="rounded-xl font-black text-[#D4AF37] hover:bg-[#D4AF37]/10 flex items-center gap-2 mx-auto">
                <Eye class="h-4 w-4" />
                عرض الملف
              </Button>
            </TableCell>
          </TableRow>
          
          <TableRow v-if="filteredPilgrims.length === 0">
             <TableCell colspan="6" class="h-64 text-center">
                <div class="flex flex-col items-center justify-center space-y-3 opacity-40">
                   <Users class="h-12 w-12 text-[#E6D2B5]" />
                   <p class="font-black text-[#8D6E63]">لم يتم العثور على نتائج للبحث</p>
                </div>
             </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- Small Centered Profile Modal -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="max-w-[450px] bg-white/95 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] p-0 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 relative text-right">
          <div class="flex items-center gap-4">
             <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center text-[#D4AF37] shadow-lg">
                <User class="h-6 w-6" />
             </div>
             <div>
                <DialogTitle class="text-xl font-black text-[#3E2723]">ملف المعتمر</DialogTitle>
                <p class="text-[10px] text-[#C3A988] font-black uppercase tracking-widest mt-0.5">تفاصيل البيانات الشخصية</p>
             </div>
          </div>
          <Button @click="isModalOpen = false" variant="ghost" size="icon" class="absolute left-6 top-1/2 -translate-y-1/2 rounded-full h-10 w-10 text-[#C3A988] hover:text-[#3E2723]">
             <X class="h-6 w-6" />
          </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
          <div class="flex flex-col items-center text-center space-y-4">
             <div class="h-24 w-24 rounded-[2rem] overflow-hidden bg-gradient-to-br from-[#E6D2B5] to-[#C3A988] flex items-center justify-center text-4xl text-[#3E2723] font-black shadow-xl border-4 border-white">
                <img v-if="selectedPilgrim?.photo" :src="getImageUrl(selectedPilgrim.photo)" class="h-full w-full object-cover" />
                <span v-else>{{ selectedPilgrim?.name.charAt(0) }}</span>
             </div>
             <div>
                <h3 class="text-2xl font-black text-[#3E2723] leading-tight">{{ selectedPilgrim?.name }}</h3>
                <Badge :class="[getStatusBadge(selectedPilgrim?.status).color, 'mt-2 font-black rounded-lg border-none px-4 py-1.5']">
                    {{ getStatusBadge(selectedPilgrim?.status).label }}
                </Badge>
             </div>
          </div>

          <Separator class="bg-[#E6D2B5]/20" />

          <!-- Details Grid -->
          <div class="grid grid-cols-2 gap-4">
             <div class="p-4 bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/10 space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <CreditCard class="h-3 w-3" /> رقم الجواز
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedPilgrim?.passport }}</p>
             </div>
             <div class="p-4 bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/10 space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <Globe class="h-3 w-3" /> الجنسية
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedPilgrim?.nationality }}</p>
             </div>
             <div class="p-4 bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/10 space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <Phone class="h-3 w-3" /> رقم التواصل
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedPilgrim?.phone }}</p>
             </div>
             <div class="p-4 bg-[#FDFCF5] rounded-2xl border border-[#E6D2B5]/10 space-y-1">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter flex items-center gap-1.5">
                   <Building2 class="h-3 w-3" /> المجموعة
                </p>
                <p class="text-sm font-black text-[#3E2723]">{{ selectedPilgrim?.groupName }}</p>
             </div>
          </div>

          <div class="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3 text-right shadow-sm">
             <ShieldCheck class="h-5 w-5 text-blue-600 shrink-0" />
             <p class="text-[11px] text-blue-700 font-bold leading-relaxed">تم التحقق من بيانات الهوية والمطابقة الأمنية من قبل إدارة العمليات المركزية.</p>
          </div>
        </div>

        <div class="px-8 py-5 bg-[#3E2723] flex items-center justify-between">
            <div class="flex items-center gap-2">
                <Calendar class="h-4 w-4 text-[#D4AF37]" />
                <p class="text-[10px] text-[#E6D2B5] font-black uppercase tracking-widest">تحت إشراف: {{ authStore.user?.full_name }}</p>
            </div>
            <Button variant="ghost" class="h-8 text-[10px] font-black text-[#D4AF37] hover:bg-white/10 uppercase tracking-widest px-0">تعديل بيانات التواصل</Button>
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
