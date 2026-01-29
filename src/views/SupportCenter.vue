<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { supportService } from '@/services/supportService'
import { 
  Button 
} from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { 
  LifeBuoy, 
  Plus, 
  MessageSquare, 
  Send, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ChevronLeft,
  User,
  Shield,
  Search,
  X
} from 'lucide-vue-next'

const authStore = useAuthStore()
const tickets = ref([])
const isCreateModalOpen = ref(false)
const isDetailModalOpen = ref(false)
const isCloseConfirmOpen = ref(false)
const selectedTicket = ref(null)

const newTicketForm = ref({
    subject: '',
    description: ''
})

const replyContent = ref('')
const isSendingReply = ref(false)

const loadTickets = async () => {
    try {
        tickets.value = await supportService.getTickets(authStore.user?.id, authStore.isAdmin || authStore.user?.role === 'SUPPORT')
    } catch (error) {
        console.error('Failed to load tickets:', error)
    }
}

onMounted(async () => {
    await loadTickets()
})

const handleCreateTicket = async () => {
    if (!newTicketForm.value.subject || !newTicketForm.value.description) return
    
    try {
        await supportService.createTicket({
            userId: authStore.user?.id,
            userName: authStore.user?.full_name,
            subject: newTicketForm.value.subject,
            description: newTicketForm.value.description
        })
        newTicketForm.value = { subject: '', description: '' }
        isCreateModalOpen.value = false
        await loadTickets()
    } catch (error) {
        console.error('Failed to create ticket:', error)
    }
}

const openTicketDetails = async (ticket) => {
    selectedTicket.value = ticket
    isDetailModalOpen.value = true
    try {
        const freshTicket = await supportService.getTicketById(ticket.id)
        if (freshTicket) {
            selectedTicket.value = freshTicket
        }
    } catch (error) {
        console.error('Failed to load fresh ticket:', error)
    }
}

const handleSendReply = async () => {
    if (!replyContent.value.trim() || !selectedTicket.value) return
    
    isSendingReply.value = true
    try {
        await supportService.addReply(selectedTicket.value.id, {
            senderId: authStore.user?.id,
            senderName: authStore.user?.full_name,
            senderRole: authStore.user?.role,
            text: replyContent.value,
            isStaff: authStore.isAdmin || authStore.user?.role === 'SUPPORT'
        })
        replyContent.value = ''
        // No need to reload everything, the service updates the reactive ref internally if we were using it properly, 
        // but here we just re-fetch to be safe or update local state
        const updatedTicket = await supportService.getTicketById(selectedTicket.value.id)
        selectedTicket.value = updatedTicket
    } catch (error) {
        console.error('Failed to send reply:', error)
    } finally {
        isSendingReply.value = false
    }
}

const updateStatus = async (status) => {
    if (!selectedTicket.value) return
    try {
        await supportService.updateStatus(selectedTicket.value.id, status)
        await loadTickets()
        // Update selectedTicket ref too
        selectedTicket.value = tickets.value.find(t => t.id === selectedTicket.value.id)
    } catch (error) {
        console.error('Failed to update status:', error)
    }
}

const handleCloseTicket = async () => {
    if (!selectedTicket.value) return
    try {
        await supportService.updateStatus(selectedTicket.value.id, 'CLOSED')
        await loadTickets()
        selectedTicket.value = tickets.value.find(t => t.id === selectedTicket.value.id)
        isCloseConfirmOpen.value = false
    } catch (error) {
        console.error('Failed to close ticket:', error)
    }
}

const getStatusBadge = (status) => {
    switch (status) {
        case 'OPEN': return { label: 'مفتوحة', class: 'bg-blue-100 text-blue-700 border-blue-200' }
        case 'PENDING': return { label: 'قيد الانتظار', class: 'bg-amber-100 text-amber-700 border-amber-200' }
        case 'RESOLVED': return { label: 'تم الحل', class: 'bg-green-100 text-green-700 border-green-200' }
        case 'CLOSED': return { label: 'منتهية', class: 'bg-gray-100 text-gray-700 border-gray-200 opacity-60' }
        default: return { label: status, class: 'bg-gray-100 text-gray-700 border-gray-200' }
    }
}

const statusFilter = ref('ALL')
const filteredTickets = computed(() => {
    if (statusFilter.value === 'ALL') return tickets.value
    return tickets.value.filter(t => t.status === statusFilter.value)
})

</script>

<template>
  <div class="p-6 sm:p-10 space-y-8 animate-in fade-in duration-700" dir="rtl">
    
    <!-- HEADER SECTION -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
      <div class="space-y-1">
        <h2 class="text-4xl font-black text-[#3E2723] tracking-tight flex items-center gap-3">
          <LifeBuoy class="h-10 w-10 text-[#D4AF37]" />
          مركز الدعم والمساعدة
        </h2>
        <p class="text-[#8D6E63] font-bold text-sm flex items-center gap-2 pr-1">
          <Shield class="h-4 w-4 text-[#D4AF37]" />
          مرحباً بك، <span class="text-[#3E2723]">{{ authStore.user?.full_name }}</span> ({{ authStore.roleLabel }}) - نحن هنا لخدمتك
        </p>
      </div>
      <Button @click="isCreateModalOpen = true" class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 px-8 shadow-xl font-black text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-3">
        <Plus class="h-6 w-6" />
        إنشاء تذكرة جديدة
      </Button>
    </div>

    <!-- MAIN CONTENT GRID -->
    <div class="grid grid-cols-1 gap-8">
      
      <!-- TICKETS LIST CARD -->
      <Card class="bg-white/60 backdrop-blur-xl border-[#E6D2B5]/40 shadow-2xl rounded-[3rem] overflow-hidden">
        <CardHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 flex flex-row items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="p-3 bg-[#E6D2B5]/20 rounded-2xl">
              <MessageSquare class="h-6 w-6 text-[#3E2723]" />
            </div>
            <div>
              <CardTitle class="text-2xl font-black text-[#3E2723]">تذاكر الدعم الخاصة بك</CardTitle>
              <CardDescription class="text-[#8D6E63] font-bold">تابع حالة طلباتك وتواصل مع فريقنا</CardDescription>
            </div>
          </div>
          
          <div class="flex gap-2">
            <Button 
                v-for="s in ['ALL', 'OPEN', 'PENDING', 'RESOLVED', 'CLOSED']" 
                :key="s"
                @click="statusFilter = s"
                variant="ghost" 
                :class="[
                    'rounded-xl px-4 py-2 font-black text-xs transition-all',
                    statusFilter === s ? 'bg-[#3E2723] text-[#E6D2B5]' : 'text-[#8D6E63] hover:bg-[#E6D2B5]/20'
                ]"
            >
                {{ s === 'ALL' ? 'الكل' : getStatusBadge(s).label }}
            </Button>
          </div>
        </CardHeader>
        
        <CardContent class="p-0">
          <div v-if="filteredTickets.length === 0" class="p-20 text-center space-y-4">
            <div class="h-20 w-20 bg-[#E6D2B5]/20 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle class="h-10 w-10 text-[#C3A988]" />
            </div>
            <p class="text-[#8D6E63] font-black text-lg">لا توجد تذاكر حالياً</p>
            <Button @click="isCreateModalOpen = true" variant="link" class="text-[#D4AF37] font-black underline">بادر بإنشاء تذكرة إذا واجهت أي مشكلة</Button>
          </div>
          
          <div v-else class="divide-y divide-[#E6D2B5]/10">
            <div 
                v-for="ticket in filteredTickets" 
                :key="ticket.id"
                @click="openTicketDetails(ticket)"
                class="px-10 py-6 hover:bg-[#FDFCF5] transition-all cursor-pointer group flex items-center justify-between gap-6"
            >
                <div class="flex items-center gap-6 flex-1 min-w-0">
                    <div class="h-14 w-14 rounded-2xl bg-white border border-[#E6D2B5]/40 flex items-center justify-center flex-shrink-0 shadow-sm transition-transform group-hover:scale-110">
                        <component 
                            :is="ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? CheckCircle2 : ticket.status === 'PENDING' ? Clock : AlertCircle" 
                            :class="['h-7 w-7', getStatusBadge(ticket.status).class.split(' ')[1]]"
                        />
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-3 mb-1">
                            <h4 class="text-xl font-black text-[#3E2723] truncate">{{ ticket.subject }}</h4>
                            <Badge variant="outline" :class="[getStatusBadge(ticket.status).class, 'rounded-full font-black text-[10px] px-3']">
                                {{ getStatusBadge(ticket.status).label }}
                            </Badge>
                        </div>
                        <p class="text-[#8D6E63] font-bold text-sm truncate opacity-70">
                            #{{ ticket.id }} • تم الإنشاء في {{ new Date(ticket.createdAt).toLocaleDateString('ar-SA') }}
                        </p>
                    </div>
                </div>

                <div class="flex items-center gap-4">
                    <div class="text-left hidden md:block">
                        <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest">{{ ticket.replies.length }} رسائل</p>
                        <p class="text-[9px] text-[#8D6E63] font-bold">آخر تحديث: {{ new Date(ticket.replies[ticket.replies.length-1].sentAt).toLocaleTimeString('ar-SA') }}</p>
                    </div>
                    <ChevronLeft class="h-6 w-6 text-[#C3A988] transition-transform group-hover:-translate-x-2" />
                </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
    </div>

    <!-- CREATE TICKET MODAL -->
    <Dialog v-model:open="isCreateModalOpen">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#3E2723] text-center flex-shrink-0 relative">
            <div class="flex justify-center mb-2">
                <div class="h-12 w-12 bg-[#D4AF37] rounded-2xl flex items-center justify-center shadow-lg">
                    <Plus class="h-6 w-6 text-white" />
                </div>
            </div>
            <DialogTitle class="text-2xl font-black text-white text-center">تذكرة دعم جديدة</DialogTitle>
            <DialogDescription class="text-[#E6D2B5] font-bold text-xs text-center mt-1">
                اشرح مشكلتك بوضوح لنتمكن من مساعدتك
            </DialogDescription>
            <Button @click="isCreateModalOpen = false" variant="ghost" class="absolute top-4 left-4 h-8 w-8 p-0 text-white/50 hover:text-white hover:bg-white/10 rounded-full">
                <X class="h-5 w-5" />
            </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
            <div class="space-y-2">
                <Label class="font-black text-[#3E2723] text-sm">موضوع التذكرة</Label>
                <Input 
                    v-model="newTicketForm.subject" 
                    placeholder="مثال: مشكلة في تفعيل البطاقة" 
                    class="h-12 rounded-xl border-[#E6D2B5]/60 font-bold text-sm focus:ring-2 focus:ring-[#D4AF37]/20 transition-all"
                />
            </div>
            <div class="space-y-2">
                <Label class="font-black text-[#3E2723] text-sm">وصف المشكلة</Label>
                <Textarea 
                    v-model="newTicketForm.description" 
                    placeholder="اكتب تفاصيل المشكلة هنا..." 
                    class="min-h-[120px] rounded-xl border-[#E6D2B5]/60 font-bold text-sm resize-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all"
                />
            </div>
        </div>

        <DialogFooter class="p-6 bg-white/20 flex justify-center gap-3">
            <Button @click="isCreateModalOpen = false" variant="outline" class="rounded-2xl h-12 px-6 font-black border-[#E6D2B5]/60 hover:bg-[#E6D2B5]/20">إلغاء</Button>
            <Button @click="handleCreateTicket" class="rounded-2xl h-12 px-8 font-black bg-[#3E2723] text-white hover:bg-black shadow-lg transition-all active:scale-95 flex items-center gap-2">
                <Send class="h-4 w-4" />
                إرسال التذكرة
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- TICKET DETAIL MODAL (Chat Interface) -->
    <Dialog v-model:open="isDetailModalOpen">
      <DialogContent class="max-w-2xl bg-[#FDFCF5] border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right flex flex-col max-h-[90vh] h-[800px]">
        <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-[#3E2723] text-center flex-shrink-0 relative z-20">
            <div class="flex justify-center mb-4">
                <Badge variant="outline" :class="[getStatusBadge(selectedTicket?.status).class, 'rounded-full font-black text-xs px-4 py-1.5 shadow-lg border-2']">
                    {{ getStatusBadge(selectedTicket?.status).label }}
                </Badge>
            </div>
            <DialogTitle class="text-3xl font-black text-white text-center">{{ selectedTicket?.subject }}</DialogTitle>
            <DialogDescription class="text-[#E6D2B5] font-bold text-sm text-center mt-2 opacity-80">
                رقم التذكرة: #{{ selectedTicket?.id }} • تاريخ الفتح: {{ new Date(selectedTicket?.createdAt).toLocaleString('ar-SA') }}
            </DialogDescription>
            <Button @click="isDetailModalOpen = false" variant="ghost" class="absolute top-4 left-4 h-10 w-10 p-0 text-white/30 hover:text-white hover:bg-white/10 rounded-full">
                <X class="h-6 w-6" />
            </Button>
        </DialogHeader>

        <!-- Scrollable Content Area -->
        <div class="flex-grow overflow-y-auto custom-scroll flex flex-col bg-[#FDFCF5]/40 backdrop-blur-sm relative">
            <!-- Ticket Description Box -->
            <div class="p-8 bg-white border-b border-[#E6D2B5]/20 flex-shrink-0">
                <div class="p-6 bg-[#FDFCF5] rounded-3xl border border-[#D4AF37]/10 relative shadow-sm">
                    <div class="absolute -top-3 right-6 bg-[#D4AF37] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-md">
                        محتوى التذكرة الأصلي
                    </div>
                    <p class="text-[#3E2723] font-bold text-md leading-relaxed">
                        {{ selectedTicket?.description }}
                    </p>
                    <div class="mt-4 flex items-center gap-2 text-[10px] font-black text-[#C3A988]">
                        <User class="h-3 w-3" />
                        بواسطة: {{ selectedTicket?.userName }}
                    </div>
                </div>
            </div>

            <!-- Chat History Container -->
            <div class="flex-grow p-10 space-y-8 bg-white/30">
                <div class="flex items-center justify-center gap-4 mb-4">
                    <div class="h-px flex-grow bg-gradient-to-l from-transparent to-[#E6D2B5]/40"></div>
                    <span class="text-[10px] font-black text-[#C3A988] uppercase tracking-[0.3em]">سجل المحادثة</span>
                    <div class="h-px flex-grow bg-gradient-to-r from-transparent to-[#E6D2B5]/40"></div>
                </div>

                <div 
                    v-for="reply in selectedTicket?.replies" 
                    :key="reply.id"
                    :class="['flex flex-col max-w-[85%] animate-in fade-in slide-in-from-bottom-2 duration-300', reply.isStaff ? 'ml-auto items-start' : 'mr-auto items-end']"
                >
                    <div :class="['flex items-center gap-2 mb-1.5 px-2', reply.isStaff ? 'flex-row' : 'flex-row-reverse']">
                        <span v-if="reply.isStaff" class="bg-[#D4AF37] text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase shadow-sm">الدعم الفني</span>
                        <span class="text-[10px] font-black text-[#C3A988]">{{ reply.senderName }}</span>
                        <span class="text-[9px] text-[#C3A988] opacity-60">{{ new Date(reply.sentAt).toLocaleTimeString('ar-SA', {hour: '2-digit', minute:'2-digit'}) }}</span>
                    </div>
                    <div :class="[
                        'p-5 rounded-[2rem] font-bold text-sm shadow-sm border leading-loose transition-all hover:shadow-md',
                        reply.isStaff 
                            ? 'bg-white text-[#3E2723] border-[#E6D2B5]/40 rounded-tr-none' 
                            : 'bg-[#3E2723] text-[#E6D2B5] border-[#3E2723] rounded-tl-none'
                    ]">
                        {{ reply.text }}
                    </div>
                </div>
            </div>
        </div>

        <!-- Sticky Bottom Actions -->
        <div class="mt-auto sticky bottom-0 z-30 bg-white border-t border-[#E6D2B5]/30 shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
            <div v-if="authStore.isAdmin || authStore.user?.role === 'SUPPORT'" class="p-8 space-y-4">
                <!-- Admin Status Update -->
                <div v-if="selectedTicket?.status !== 'CLOSED'" class="flex items-center justify-between gap-3 mb-2 pb-2">
                    <div class="flex items-center gap-3">
                        <span class="text-[#8D6E63] font-black text-[10px] uppercase tracking-wider">تحديث حالة التذكرة:</span>
                        <Button 
                            v-for="st in ['OPEN', 'PENDING', 'RESOLVED']" 
                            :key="st"
                            @click="updateStatus(st)"
                            variant="ghost" 
                            size="sm"
                            :class="[
                                'rounded-xl px-4 py-1 h-8 font-black text-[10px] transition-all border',
                                selectedTicket?.status === st ? getStatusBadge(st).class : 'border-transparent text-[#C3A988] hover:bg-[#E6D2B5]/10'
                            ]"
                        >
                            {{ getStatusBadge(st).label }}
                        </Button>
                    </div>

                    <Button 
                        @click="isCloseConfirmOpen = true"
                        variant="destructive"
                        class="rounded-xl h-9 px-4 font-black text-[10px] bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border-red-200 transition-all shadow-sm active:scale-95"
                    >
                        إغلاق التذكرة
                    </Button>
                </div>

                <!-- Reply Input Container -->
                <div v-if="selectedTicket?.status !== 'CLOSED'" class="space-y-4">
                    <div class="relative bg-[#FDFCF5] rounded-2xl border-2 border-[#E6D2B5]/40 shadow-inner focus-within:border-[#D4AF37]/40 focus-within:ring-4 focus-within:ring-[#D4AF37]/5 transition-all">
                        <Textarea 
                            v-model="replyContent" 
                            placeholder="اكتب ردك هنا بالتفصيل للمستخدم..." 
                            class="border-none bg-transparent min-h-[100px] p-4 font-bold text-md focus-visible:ring-0 resize-none text-right"
                            :disabled="isSendingReply || selectedTicket?.status === 'RESOLVED' || selectedTicket?.status === 'CLOSED'"
                        />
                    </div>
                    <div class="flex justify-center">
                        <Button 
                            @click="handleSendReply" 
                            :disabled="isSendingReply || !replyContent.trim() || selectedTicket?.status === 'RESOLVED' || selectedTicket?.status === 'CLOSED'"
                            class="rounded-xl px-16 h-14 bg-[#3E2723] hover:bg-black text-[#E6D2B5] transition-all active:scale-95 flex items-center gap-3 shadow-[0_15px_30px_rgba(62,39,35,0.2)] font-black text-lg group"
                        >
                            <Send class="h-6 w-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                            إرسال الرد للمستخدم
                        </Button>
                    </div>
                </div>
                <p v-if="selectedTicket?.status === 'RESOLVED'" class="text-center text-[10px] font-black text-green-600">هذه التذكرة مغلقة حالياً. تم حل المشكلة.</p>
                <p v-if="selectedTicket?.status === 'CLOSED'" class="text-center text-sm font-black text-red-600 py-4 bg-red-50 rounded-2xl border border-red-100">تم إغلاق هذه التذكرة نهائياً.</p>
                <div class="flex items-center justify-center gap-2 mt-2">
                    <div class="h-px w-8 bg-[#E6D2B5]"></div>
                    <p class="text-[9px] font-black text-[#C3A988] uppercase tracking-[0.3em]">Nusuk Support Management</p>
                    <div class="h-px w-8 bg-[#E6D2B5]"></div>
                </div>
            </div>
            <!-- User Info Message for non-staff -->
            <div v-else class="p-8 text-center bg-white">
                 <p v-if="selectedTicket?.status === 'RESOLVED' || selectedTicket?.status === 'CLOSED'" class="text-green-600 font-black text-sm">تم إغلاق هذه التذكرة بنجاح. شكراً لتواصلك معنا.</p>
                 <p v-else class="text-[#8D6E63] font-bold text-xs uppercase tracking-widest">فريق الدعم سيقوم بالرد على استفسارك قريباً، يرجى الانتظار.</p>
            </div>
        </div>
      </DialogContent>
    </Dialog>

    <!-- CLOSE TICKET CONFIRMATION MODAL -->
    <AlertDialog v-model:open="isCloseConfirmOpen">
      <AlertDialogContent class="max-w-md bg-white border-[#E6D2B5] rounded-[2rem] shadow-2xl p-8 text-center">
        <AlertDialogHeader>
            <div class="mx-auto bg-red-50 p-4 rounded-full mb-4 w-fit border border-red-100">
                <AlertCircle class="h-10 w-10 text-red-600" />
            </div>
            <AlertDialogTitle class="text-2xl font-black text-[#3E2723] text-center">هل أنت متأكد من إغلاق التذكرة؟</AlertDialogTitle>
            <AlertDialogDescription class="text-[#8D6E63] font-bold text-center mt-4">
                بمجرد إغلاق التذكرة، لن يتمكن المستخدم أو فريق الدعم من إضافة أي ردود أخرى. سيتم اعتبار المشكلة منتهية.
            </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter class="sm:justify-center gap-4 mt-8">
            <AlertDialogCancel class="rounded-xl min-w-[120px] font-black h-12 border-[#E6D2B5] hover:bg-[#E6D2B5]/10">تراجع</AlertDialogCancel>
            <AlertDialogAction @click="handleCloseTicket" class="rounded-xl min-w-[120px] font-black h-12 bg-red-600 hover:bg-red-700 text-white shadow-lg">إغلاق نهائي</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

  </div>
</template>

<style scoped>
.custom-scroll::-webkit-scrollbar {
  width: 6px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 12px;
}
.custom-scroll::-webkit-scrollbar-thumb:hover {
  background: #C3A988;
}

/* Animations */
.animate-in {
  animation-duration: 0.6s;
  animation-fill-mode: both;
}
@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.fade-in { animation-name: fade-in; }
</style>
