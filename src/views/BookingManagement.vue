<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { bookingService } from '@/services/bookingService'
const authStore = useAuthStore()

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { 
  ClipboardList, 
  Search, 
  Plus, 
  Edit2, 
  XCircle, 
  CheckCircle, 
  User, 
  Calendar, 
  Package,
  Info,
  Clock,
  AlertCircle
} from 'lucide-vue-next'

const bookings = ref([])
const searchQuery = ref('')
const isEditRequestOpen = ref(false)
const isCancelRequestOpen = ref(false)
const isReviewingEdit = ref(false)
const currentBooking = ref(null)
const editForm = ref({
  companions: 0,
  duration: ''
})

onMounted(async () => {
    bookings.value = await bookingService.getBookings(authStore.user?.id, authStore.isAdmin)
})

const filteredBookings = computed(() => {
    return bookings.value.filter(b => 
        b.packageName.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        b.userName?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        b.status.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
})

const openEditRequest = (booking) => {
    currentBooking.value = booking
    editForm.value = {
        companions: booking.companions,
        duration: booking.duration
    }
    isEditRequestOpen.value = true
}

const submitEditRequest = async () => {
    await bookingService.requestEdit(currentBooking.value.id, editForm.value)
    bookings.value = await bookingService.getBookings(authStore.user?.id, authStore.isAdmin)
    isEditRequestOpen.value = false
}

const openCancelRequest = (booking) => {
    currentBooking.value = booking
    isCancelRequestOpen.value = true
}

const submitCancelRequest = async () => {
    await bookingService.requestCancel(currentBooking.value.id)
    bookings.value = await bookingService.getBookings(authStore.user?.id, authStore.isAdmin)
    isCancelRequestOpen.value = false
}

// Admin Actions
const openReviewEdit = (booking) => {
    currentBooking.value = booking
    isReviewingEdit.value = true
}

const handleApproveEdit = async () => {
    await bookingService.approveEdit(currentBooking.value.id)
    bookings.value = await bookingService.getBookings(authStore.user?.id, authStore.isAdmin)
    isReviewingEdit.value = false
}

const handleRejectEdit = async () => {
    await bookingService.rejectEdit(currentBooking.value.id)
    bookings.value = await bookingService.getBookings(authStore.user?.id, authStore.isAdmin)
    isReviewingEdit.value = false
}

const handleApproveCancel = async (booking) => {
    await bookingService.approveCancel(booking.id)
    bookings.value = await bookingService.getBookings(authStore.user?.id, authStore.isAdmin)
}

const getStatusBadge = (status) => {
    switch(status) {
        case 'CONFIRMED': return { label: 'مؤكد', variant: 'success', class: 'bg-green-50 text-green-700 border-green-100' }
        case 'PENDING_EDIT': return { label: 'طلب تعديل قيد المراجعة', variant: 'warning', class: 'bg-amber-50 text-amber-700 border-amber-100' }
        case 'PENDING_CANCELLATION': return { label: 'طلب إلغاء قيد المراجعة', variant: 'warning', class: 'bg-orange-50 text-orange-700 border-orange-100' }
        case 'CANCELLED': return { label: 'ملغي', variant: 'destructive', class: 'bg-red-50 text-red-700 border-red-100' }
        default: return { label: status, variant: 'outline', class: '' }
    }
}
</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">
            {{ authStore.isAdmin ? 'إدارة كافة الحجوزات' : 'حجوزاتي' }}
        </h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <ClipboardList class="h-4 w-4 text-[#D4AF37]" />
            {{ authStore.isAdmin ? 'مراجعة واعتماد طلبات التعديل والإلغاء' : 'متابعة حالة حجوزاتك وإدارتها' }}
        </p>
      </div>
    </div>

    <!-- MAIN CARD -->
    <Card class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden text-right">
      <CardHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/20">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div class="relative flex-1 max-w-md">
                <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988]" />
                <Input 
                    v-model="searchQuery"
                    placeholder="بحث في الحجوزات..." 
                    class="h-12 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-sm font-bold shadow-sm"
                />
            </div>
            <div class="flex items-center gap-4">
                <Badge variant="outline" class="h-10 px-4 border-[#E6D2B5]/60 text-[#3E2723] font-black">
                    إجمالي السجلات: {{ bookings.length }}
                </Badge>
            </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">
        <div class="overflow-x-auto">
            <Table>
                <TableHeader class="bg-[#3E2723]/5">
                    <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
                        <TableHead class="text-right py-6 font-black text-[#3E2723] pr-10">الباقة</TableHead>
                        <TableHead v-if="authStore.isAdmin" class="text-right font-black text-[#3E2723]">المستخدم</TableHead>
                        <TableHead class="text-right font-black text-[#3E2723]">المرافقين</TableHead>
                        <TableHead class="text-right font-black text-[#3E2723]">المدة</TableHead>
                        <TableHead class="text-right font-black text-[#3E2723]">الحالة</TableHead>
                        <TableHead class="text-center font-black text-[#3E2723] pl-10">الإجراءات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="booking in filteredBookings" :key="booking.id" class="border-[#E6D2B5]/10 hover:bg-[#E6D2B5]/5 transition-colors">
                        <TableCell class="py-6 pr-10 font-bold text-[#3E2723]">
                            {{ booking.packageName }}
                        </TableCell>
                        <TableCell v-if="authStore.isAdmin">
                            <div class="flex items-center gap-2">
                                <User class="h-4 w-4 text-[#D4AF37]" />
                                <span class="font-bold">{{ booking.userName }}</span>
                            </div>
                        </TableCell>
                        <TableCell class="font-bold">{{ booking.companions }}</TableCell>
                        <TableCell class="font-bold">{{ booking.duration }}</TableCell>
                        <TableCell>
                            <Badge :class="getStatusBadge(booking.status).class" class="px-4 py-1.5 rounded-xl font-black text-[10px] border shadow-sm">
                                {{ getStatusBadge(booking.status).label }}
                            </Badge>
                        </TableCell>
                        <TableCell class="text-center pl-10">
                            <!-- USER ACTIONS -->
                            <div v-if="!authStore.isAdmin" class="flex items-center justify-center gap-2">
                                <Button 
                                    v-if="booking.status === 'CONFIRMED'"
                                    variant="outline" size="sm" @click="openEditRequest(booking)"
                                    class="h-9 rounded-xl border-[#E6D2B5] text-[#3E2723] font-black text-xs hover:bg-[#E6D2B5]/20 gap-2"
                                >
                                    <Edit2 class="h-3.5 w-3.5" /> طلب تعديل
                                </Button>
                                <Button 
                                    v-if="booking.status === 'CONFIRMED'"
                                    variant="ghost" size="sm" @click="openCancelRequest(booking)"
                                    class="h-9 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 font-black text-xs gap-2"
                                >
                                    <XCircle class="h-3.5 w-3.5" /> طلب إلغاء
                                </Button>
                                <span v-else class="text-[10px] font-bold text-[#C3A988] italic">قيد المراجعة</span>
                            </div>

                            <!-- ADMIN ACTIONS -->
                            <div v-else class="flex items-center justify-center gap-2">
                                <Button 
                                    v-if="booking.status === 'PENDING_EDIT'"
                                    variant="outline" size="sm" @click="openReviewEdit(booking)"
                                    class="h-9 rounded-xl border-[#D4AF37] text-[#3E2723] font-black text-xs hover:bg-[#D4AF37]/10 gap-2"
                                >
                                    <AlertCircle class="h-3.5 w-3.5 text-[#D4AF37]" /> مراجعة التعديل
                                </Button>
                                <Button 
                                    v-if="booking.status === 'PENDING_CANCELLATION'"
                                    variant="outline" size="sm" @click="handleApproveCancel(booking)"
                                    class="h-9 rounded-xl border-red-200 text-red-600 font-black text-xs hover:bg-red-50 gap-2"
                                >
                                    <CheckCircle class="h-3.5 w-3.5" /> تأكيد الإلغاء
                                </Button>
                                <span v-if="booking.status === 'CONFIRMED'" class="text-[10px] font-bold text-green-600">نشط</span>
                                <span v-if="booking.status === 'CANCELLED'" class="text-[10px] font-bold text-red-400">ملغي</span>
                            </div>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
            <div v-if="filteredBookings.length === 0" class="py-20 text-center">
                <ClipboardList class="h-12 w-12 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
                <p class="text-[#8D6E63] font-bold">لا يوجد سجلات حجوزات للعرض حالياً.</p>
            </div>
        </div>
      </CardContent>
    </Card>

    <!-- EDIT REQUEST DIALOG (USER) -->
    <Dialog v-model:open="isEditRequestOpen">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40">
          <DialogTitle class="text-2xl font-black text-[#3E2723]">طلب تعديل بيانات الحجز</DialogTitle>
          <DialogDescription class="font-bold text-[#8D6E63] mt-2">سيتم إرسال التعديلات للمراجعة ولن تطبق إلا بعد موافقة الإدارة.</DialogDescription>
        </DialogHeader>

        <div class="p-8 space-y-6">
            <div class="space-y-2">
                <Label class="font-black text-[#3E2723]">عدد المرافقين</Label>
                <Input v-model.number="editForm.companions" type="number" class="h-12 rounded-xl" />
            </div>
            <div class="space-y-2">
                <Label class="font-black text-[#3E2723]">مدة الإقامة المطلوبة</Label>
                <Input v-model="editForm.duration" placeholder="مثال: 12 يوم" class="h-12 rounded-xl" />
            </div>
        </div>

        <DialogFooter class="p-8 border-t border-[#E6D2B5]/10 bg-white/20 gap-3 justify-center">
            <Button variant="outline" @click="isEditRequestOpen = false" class="flex-1 rounded-xl h-12 font-black border-[#E6D2B5] text-[#3E2723]">إلغاء</Button>
            <Button @click="submitEditRequest" class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-xl h-12 font-black shadow-lg transition-all">إرسال الطلب</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- CANCEL REQUEST DIALOG (USER) - COMPACT & CENTERED -->
    <AlertDialog v-model:open="isCancelRequestOpen">
      <AlertDialogContent class="max-w-[350px] bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2rem] shadow-2xl p-8 text-center border-none overflow-hidden animate-in zoom-in duration-300">
        <AlertDialogHeader class="flex flex-col items-center text-center space-y-4">
          <div class="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center border border-red-100 shadow-sm mb-2">
             <XCircle class="h-6 w-6 text-red-500" />
          </div>
          <AlertDialogTitle class="text-xl font-black text-[#3E2723] w-full text-center">إلغاء الحجز</AlertDialogTitle>
          <AlertDialogDescription class="font-bold text-[#8D6E63] text-[11px] leading-relaxed max-w-[280px] mx-auto text-center">
             هل أنت متأكد من رغبتك في إرسال طلب إلغاء لهذا الحجز؟ تخضع عملية الإلغاء لسياسة الشركة وبانتظار موافقة الإدارة.
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div class="flex gap-3 mt-8 justify-center flex-row-reverse w-full">
            <AlertDialogAction @click="submitCancelRequest" class="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl h-11 px-4 font-black shadow-md text-xs transition-all">تأكيد الطلب</AlertDialogAction>
            <AlertDialogCancel class="flex-1 rounded-xl h-11 px-4 font-black border-[#E6D2B5]/60 text-[#8D6E63] text-xs hover:bg-[#E6D2B5]/10">تراجع</AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>

    <!-- REVIEW EDIT DIALOG (ADMIN) -->
    <Dialog v-model:open="isReviewingEdit">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#D4AF37]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-8 py-6 border-b border-[#D4AF37]/20 bg-[#D4AF37]/5">
          <DialogTitle class="text-2xl font-black text-[#3E2723]">مراجعة طلب التعديل</DialogTitle>
          <DialogDescription class="font-bold text-[#8D6E63] mt-2">مقارنة البيانات الحالية بالبيانات المطلوبة من قبل المستخدم.</DialogDescription>
        </DialogHeader>

        <div v-if="currentBooking" class="p-8 space-y-6">
            <div class="grid grid-cols-2 gap-4">
                <div class="p-4 bg-white/40 rounded-xl border border-[#E6D2B5]/20">
                    <p class="text-[10px] font-black text-[#C3A988] mb-2 uppercase">البيانات الحالية</p>
                    <div class="space-y-2">
                        <p class="text-sm font-bold text-[#3E2723]">المرافقين: {{ currentBooking.companions }}</p>
                        <p class="text-sm font-bold text-[#3E2723]">المدة: {{ currentBooking.duration }}</p>
                    </div>
                </div>
                <div class="p-4 bg-[#D4AF37]/5 rounded-xl border border-[#D4AF37]/30 shadow-inner">
                    <p class="text-[10px] font-black text-[#D4AF37] mb-2 uppercase">البيانات المطلوبة</p>
                    <div class="space-y-2">
                        <p class="text-sm font-black text-[#3E2723]">المرافقين: {{ currentBooking.pending_changes?.companions }}</p>
                        <p class="text-sm font-black text-[#3E2723]">المدة: {{ currentBooking.pending_changes?.duration }}</p>
                    </div>
                </div>
            </div>
            <div class="bg-amber-50 p-4 rounded-xl flex items-start gap-3 border border-amber-100 italic">
                <Info class="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p class="text-[10px] font-bold text-amber-800 leading-relaxed">
                    عند اعتماد التعديل، سيتم استبدال البيانات القديمة بالبيانات المطلوبة فوراً وإخطار المستخدم.
                </p>
            </div>
        </div>

        <DialogFooter class="p-8 border-t border-[#E6D2B5]/10 bg-white/20 gap-3 justify-center">
            <Button variant="outline" @click="handleRejectEdit" class="flex-1 rounded-xl h-12 font-black border-[#E6D2B5] text-red-600 hover:bg-red-50">رفض التعديل</Button>
            <Button @click="handleApproveEdit" class="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl h-12 font-black shadow-lg">اعتماد التعديل</Button>
        </DialogFooter>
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
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
</style>
