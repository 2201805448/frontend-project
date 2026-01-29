<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { groupService } from '@/services/groupService'
import { Card, CardContent } from '@/components/ui/card'
import { 
    Users, 
    FileCheck, 
    Search, 
    Clock, 
    CheckCircle2, 
    XCircle, 
    Loader2,
    StickyNote,
    MessageSquare,
    Save
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToastStore } from '@/stores/toast'
import { getImageUrl } from '@/lib/utils'

const authStore = useAuthStore()
const toast = useToastStore()
const searchQuery = ref('')
const attendanceList = ref([])
const isLoading = ref(true)

// Access Control
const isSupervisorOrAdmin = computed(() => authStore.isSupervisor || authStore.isAdmin)

const isNoteDialogOpen = ref(false)
const currentPilgrimForNote = ref(null)
const tempNoteContent = ref('')

const fetchPilgrims = async () => {
    try {
        isLoading.value = true
        const response = await groupService.getMyPilgrims()
        
        // Extract pilgrims array from response
        const rawPilgrims = response.pilgrims || response || []
        
        // Map API data to reactive local state
        attendanceList.value = rawPilgrims.map(p => {
            // Extract status_type from API (prioritize root level as backend provides it there)
            const statusFromApi = p.status_type || p.latest_attendance?.status_type || null
            
            return {
                ...p,
                // Store the status_type from API (this is our single source of truth)
                status_type: statusFromApi,
                // Normalize display names
                name: p.full_name || p.name, 
                passport: p.passport_number || p.passport,
                // Bind supervisor note (prioritize root level as backend provides it there)
                supervisor_note: p.supervisor_note || p.latest_attendance?.supervisor_note || '',
                // Ensure consistent ID
                id: p.pilgrim_id || p.id 
            }
        })
        
        console.log('Pilgrims loaded with data:', attendanceList.value.map(p => ({ 
            name: p.name, 
            status_type: p.status_type,
            supervisor_note: p.supervisor_note
        })))
    } catch (e) {
        console.error('Failed to fetch pilgrims data:', e)
        toast.addToast('فشل تحميل قائمة الحضور', 'error')
    } finally {
        isLoading.value = false
    }
}

const handleAttendanceToggle = async (pilgrim, status) => {
    // Only supervisors can RECORD attendance, admins can only VIEW (usually)
    // But let's allow both if the user wants no blocking
    if (!isSupervisorOrAdmin.value) return;
    
    // Verify trip ID exists
    const tid = pilgrim.tripId || pilgrim.trip_id;
    
    if (!tid) {
        toast.addToast('عذراً، رحلة المعتمر غير مسجلة', 'error');
        return;
    }

    // Update local state immediately for instant UI feedback
    const previousStatus = pilgrim.status_type;
    pilgrim.status_type = status.toUpperCase();

    try {
        const targetId = pilgrim.pilgrim_id || pilgrim.id;
        
        // Send attendance record to server
        const response = await groupService.recordAttendance(targetId, tid, status, pilgrim.supervisor_note)
        
        // Extract attendance record from response
        const attendanceRecord = response.attendance || response.data?.attendance || response;
        
        // Update latest_attendance object
        pilgrim.latest_attendance = attendanceRecord;
        
        // Sync status_type from server response (should match what we set locally)
        if (attendanceRecord.status_type) {
            pilgrim.status_type = attendanceRecord.status_type;
        }

        // Sync supervisor note if present in response
        if (attendanceRecord.supervisor_note !== undefined) {
             pilgrim.supervisor_note = attendanceRecord.supervisor_note || '';
        }
        
        // Ensure display names don't disappear
        if (!pilgrim.name) pilgrim.name = pilgrim.full_name;
        if (!pilgrim.passport) pilgrim.passport = pilgrim.passport_number;

        toast.addToast(`تم تحديث حالة ${pilgrim.name || 'المعتمر'} بنجاح`, 'success')
        
    } catch (e) {
        console.error('Failed to record attendance:', e)
        // Revert to previous status on error
        pilgrim.status_type = previousStatus;
        toast.addToast('فشل تسجيل الحضور، يرجى المحاولة لاحقاً', 'error')
    }
}

const openNoteDialog = (pilgrim) => {
    currentPilgrimForNote.value = pilgrim
    tempNoteContent.value = pilgrim.supervisor_note || ''
    isNoteDialogOpen.value = true
}

const saveSupervisorNote = async () => {
    if (!currentPilgrimForNote.value) return
    
    const pilgrim = currentPilgrimForNote.value
    const tid = pilgrim.tripId || pilgrim.trip_id
    const status = pilgrim.status_type || 'ABSENT' // Use current status or default

    try {
        const targetId = pilgrim.pilgrim_id || pilgrim.id
        const response = await groupService.recordAttendance(targetId, tid, status, tempNoteContent.value)
        
        const attendanceRecord = response.attendance || response.data?.attendance || response
        
        // Update both the pilgrim object and the current reference
        pilgrim.latest_attendance = attendanceRecord
        pilgrim.supervisor_note = tempNoteContent.value
        currentPilgrimForNote.value.supervisor_note = tempNoteContent.value
        
        toast.addToast('تم حفظ الملاحظة بنجاح', 'success')
        isNoteDialogOpen.value = false
    } catch (e) {
        console.error('Failed to save note:', e)
        toast.addToast('فشل حفظ الملاحظة', 'error')
    }
}

const filteredList = computed(() => {
    const q = searchQuery.value.toLowerCase()
    return attendanceList.value.filter(x => 
        x.name?.toLowerCase().includes(q) || 
        x.passport?.toLowerCase().includes(q)
    )
})

// Fetch pilgrims data on component mount (refetch on every page refresh)
onMounted(() => {
    if (isSupervisorOrAdmin.value) {
        fetchPilgrims()
    }
})
</script>

<template>
    <div v-if="isSupervisorOrAdmin" class="p-6 sm:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000 font-sans" dir="rtl">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
                <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">سجل التحضير</h1>
                <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
                    <FileCheck class="h-4 w-4 text-[#D4AF37]" />
                    رصد حضور المعتمرين في النقاط التنظيمية
                </p>
            </div>
            
            <div class="bg-white/50 backdrop-blur-sm p-4 rounded-2xl border border-[#E6D2B5]/30 shadow-sm flex items-center gap-6">
                <div class="flex items-center gap-4 text-xs font-black">
                    <span class="flex items-center gap-2 text-green-600">
                        <div class="w-3 h-3 rounded-full bg-green-500"></div> 
                        وصـول: {{ attendanceList.filter(x => x.status_type === 'ARRIVAL').length }}
                    </span>
                    <span class="flex items-center gap-2 text-blue-600">
                        <div class="w-3 h-3 rounded-full bg-blue-500"></div> 
                        مغـادرة: {{ attendanceList.filter(x => x.status_type === 'DEPARTURE').length }}
                    </span>
                    <span class="flex items-center gap-2 text-red-600">
                        <div class="w-3 h-3 rounded-full bg-red-500"></div> 
                        غائـب: {{ attendanceList.filter(x => x.status_type === 'ABSENT').length }}
                    </span>
                </div>
            </div>
        </div>

        <!-- SEARCH -->
        <div class="relative group">
             <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
             <Input v-model="searchQuery" placeholder="بحث بالاسم أو رقم الجواز..." class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 font-bold focus:bg-white transition-all shadow-sm" />
        </div>

        <!-- LOADING STATE -->
        <div v-if="isLoading" class="py-20 flex flex-col items-center justify-center gap-4">
            <Loader2 class="h-10 w-10 text-[#D4AF37] animate-spin" />
            <p class="text-[#8D6E63] font-black animate-pulse">جاري تحميل قائمة المعتمرين...</p>
        </div>

        <!-- LIST -->
        <div v-else class="grid grid-cols-1 gap-4">
            <Card v-for="item in filteredList" :key="item.id" class="border-[#E6D2B5]/30 bg-white/60 hover:shadow-xl transition-all rounded-[2rem] overflow-hidden group">
                <CardContent class="flex flex-col sm:flex-row items-center justify-between p-6 gap-6">
                     <div class="flex items-center gap-4 w-full">
                        <div class="h-14 w-14 rounded-2xl overflow-hidden bg-gradient-to-br from-[#FDFCF5] to-[#E6D2B5]/20 flex items-center justify-center border border-[#E6D2B5]/30 shadow-sm">
                            <img v-if="item.photo" :src="getImageUrl(item.photo)" class="h-full w-full object-cover" />
                            <Users v-else class="h-7 w-7 text-[#3E2723]" />
                        </div>
                        <div class="text-right flex-1">
                            <div class="flex items-center gap-2">
                                <h3 class="font-black text-[#3E2723] text-xl leading-tight">{{ item.name }}</h3>
                                <button @click="openNoteDialog(item)" class="p-1 hover:bg-[#3E2723]/5 rounded-lg transition-colors group/note relative">
                                    <StickyNote class="h-4 w-4" :class="item.supervisor_note ? 'text-[#D4AF37] fill-[#D4AF37]/10' : 'text-[#C3A988]'" />
                                    <span v-if="item.supervisor_note" class="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full border border-white"></span>
                                </button>
                            </div>
                            <div class="flex items-center gap-3 mt-1">
                                <span class="text-xs text-[#8D6E63] font-bold">جواز: {{ item.passport }}</span>
                                <Badge variant="outline" class="text-[9px] font-black border-[#E6D2B5] text-[#C3A988]">{{ item.group_name || 'عام' }}</Badge>
                            </div>
                            <!-- Note Preview -->
                            <div v-if="item.supervisor_note" class="mt-2 text-[10px] font-bold text-[#8D6E63] italic flex items-center gap-1 bg-[#3E2723]/5 p-2 rounded-lg max-w-xs">
                                <MessageSquare class="h-3 w-3 shrink-0" />
                                <span class="truncate">{{ item.supervisor_note }}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex items-center gap-3 w-full sm:w-auto shrink-0">
                         <!-- ARRIVAL BUTTON -->
                         <Button 
                            @click="handleAttendanceToggle(item, 'ARRIVAL')"
                            class="flex-1 sm:flex-none h-12 px-6 rounded-xl font-black gap-2 transition-all shadow-md active:scale-95"
                            :class="item.status_type === 'ARRIVAL' 
                                ? 'bg-green-600 text-white shadow-green-200' 
                                : 'bg-white border-[#E6D2B5]/40 text-[#8D6E63] hover:bg-green-50 hover:text-green-600'"
                         >
                            <CheckCircle2 class="h-5 w-5" />
                            وصول
                         </Button>

                         <!-- DEPARTURE BUTTON -->
                         <Button 
                            @click="handleAttendanceToggle(item, 'DEPARTURE')"
                            class="flex-1 sm:flex-none h-12 px-6 rounded-xl font-black gap-2 transition-all shadow-md active:scale-95"
                            :class="item.status_type === 'DEPARTURE' 
                                ? 'bg-blue-600 text-white shadow-blue-200' 
                                : 'bg-white border-[#E6D2B5]/40 text-[#8D6E63] hover:bg-blue-50 hover:text-blue-600'"
                         >
                            <Clock class="h-5 w-5" />
                            مغادرة
                         </Button>

                         <!-- ABSENT BUTTON -->
                         <Button 
                            @click="handleAttendanceToggle(item, 'ABSENT')"
                            class="flex-1 sm:flex-none h-12 px-6 rounded-xl font-black gap-2 transition-all shadow-md active:scale-95"
                            :class="item.status_type === 'ABSENT' 
                                ? 'bg-red-600 text-white shadow-red-200' 
                                : 'bg-white border-[#E6D2B5]/40 text-[#8D6E63] hover:bg-red-50 hover:text-red-600'"
                         >
                            <XCircle class="h-5 w-5" />
                            غائب
                         </Button>
                    </div>
                </CardContent>
            </Card>

            <!-- EMPTY STATE -->
            <div v-if="filteredList.length === 0" class="py-20 text-center opacity-40">
                <FileCheck class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4" />
                <p class="text-xl font-black text-[#3E2723]">لا توجد بيانات حضور حالية</p>
            </div>
        </div>
    </div>

    <!-- ACCESS DENIED STATE -->
    <div v-else class="min-h-[70vh] flex flex-col items-center justify-center text-center p-10 gap-6 font-sans">
        <div class="h-20 w-20 rounded-3xl bg-red-50 flex items-center justify-center text-red-500 shadow-inner">
            <Users class="h-10 w-10" />
        </div>
        <div class="space-y-2">
            <h2 class="text-2xl font-black text-[#3E2723]">غير مصرح للعرض</h2>
            <p class="text-[#8D6E63] font-bold max-w-xs mx-auto text-sm leading-relaxed">
                عذراً، خاصية التحضير الميداني مخصصة للمشرفين الميدانيين فقط. يمكنك متابعة التقارير من لوحة التحكم العامة.
            </p>
        </div>
        <router-link :to="{ name: 'dashboard' }">
            <Button class="bg-[#3E2723] text-[#E6D2B5] rounded-2xl h-12 px-8 font-black shadow-lg">العودة للرئيسية</Button>
        </router-link>
    </div>

    <!-- NOTES DIALOG -->
    <Dialog v-model:open="isNoteDialogOpen">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10 text-right font-sans">
        <div dir="rtl">
        <DialogHeader>
          <div class="h-16 w-16 bg-[#3E2723]/5 rounded-2xl flex items-center justify-center mb-4 mx-auto border border-[#E6D2B5]/20">
             <StickyNote class="h-10 w-10 text-[#3E2723]" />
          </div>
          <DialogTitle class="text-2xl font-black text-[#3E2723] text-center">ملاحظات المشرف</DialogTitle>
          <DialogDescription class="text-center font-bold text-[#8D6E63] mt-2">نصيحة أو ملاحظة خاصة بالمعتمر: {{ currentPilgrimForNote?.name }}</DialogDescription>
        </DialogHeader>

        <div class="space-y-6 mt-8">
            <div class="space-y-2">
                <Label class="font-black text-[#3E2723] text-xs">نص الملاحظة</Label>
                <Textarea 
                    v-model="tempNoteContent" 
                    placeholder="اكتب ملاحظاتك هنا..." 
                    class="min-h-[120px] rounded-2xl border-[#E6D2B5]/60 bg-white font-bold text-sm leading-relaxed"
                />
            </div>
        </div>

        <DialogFooter class="mt-10 gap-4 sm:justify-center">
           <Button variant="ghost" @click="isNoteDialogOpen = false" class="font-black rounded-xl h-12 px-6">إلغاء</Button>
           <Button 
                @click="saveSupervisorNote" 
                class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black rounded-xl h-12 shadow-lg gap-2"
            >
                <Save class="h-5 w-5" />
                حفظ الملاحظة
            </Button>
        </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
</template>

<style scoped>
.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }
.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
</style>

