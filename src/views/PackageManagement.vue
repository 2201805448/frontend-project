<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { usePackagesStore } from '@/stores/packages'
import { useHotelsStore } from '@/stores/hotels'
import { bookingService } from '@/services/bookingService'
import { useToastStore } from '@/stores/toast'
import api from '@/lib/axios'

const authStore = useAuthStore()
const packagesStore = usePackagesStore()
const hotelsStore = useHotelsStore()
const toastStore = useToastStore()
const { packages, error } = storeToRefs(packagesStore)

onMounted(() => {
  packagesStore.fetchPackages()
  hotelsStore.fetchHotels()
})

const availableRooms = computed(() => {
    if (!currentPackage.value || !currentPackage.value.accommodation_id) return []
    const hotel = hotelsStore.hotels.find(h => h.id === currentPackage.value.accommodation_id)
    return hotel ? hotel.rooms : []
})

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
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
  Package, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Plus,
  Clock,
  Banknote,
  ListChecks,
  ChevronLeft,
  Info as InfoIcon,
  CheckCircle
} from 'lucide-vue-next'

const searchQuery = ref('')
const filteredPackages = computed(() => {
  const allPackages = packages.value || []
  return allPackages.filter(pkg => 
    (pkg.package_name || '').includes(searchQuery.value) || 
    (pkg.description || '').includes(searchQuery.value)
  )
})

const isEditing = ref(false)
const isDeleting = ref(false)
const dialogMode = ref('ADD') // 'ADD' or 'EDIT'
const currentPackage = ref(null)
const packageToDelete = ref(null)
const isViewingDetails = ref(false)
const isBookingPackage = ref(false)

const bookingForm = ref({
    companions: 1,
    duration: ''
})

const openAddDialog = () => {
  packagesStore.error = null
  dialogMode.value = 'ADD'
  currentPackage.value = {
    package_name: '',
    price: 0,
    duration_days: '',
    description: '',
    services: [],
    is_active: true,
    cancel_policy: '',
    accommodation_id: null,
    room_type: ''
  }
  isEditing.value = true
}

const openEditDialog = (pkg) => {
  packagesStore.error = null
  dialogMode.value = 'EDIT'
  // تحويل مصفوفة الخدمات إلى نص ليتمكن المستخدم من تعديله في الـ Textarea
  const servicesStr = Array.isArray(pkg.services) ? pkg.services.join('، ') : (pkg.services || '');
  currentPackage.value = { 
    ...pkg,
    services: servicesStr || (Array.isArray(pkg.features) ? pkg.features.join('، ') : (pkg.features || ''))
  }
  isEditing.value = true
}

const confirmDelete = (pkg) => {
  packageToDelete.value = pkg
  isDeleting.value = true
}

const savePackage = async () => {
  try {
    if (dialogMode.value === 'ADD') {
      await packagesStore.addPackage(currentPackage.value)
    } else {
      await packagesStore.updatePackage(currentPackage.value.id, currentPackage.value)
    }
    isEditing.value = false
  } catch (err) {
    console.error('Save failed:', err)
  }
}

const deletePackage = async () => {
  try {
    if (packageToDelete.value) {
      await packagesStore.deletePackage(packageToDelete.value.id)
      isDeleting.value = false
      packageToDelete.value = null
    }
  } catch (err) {
    console.error('Delete failed:', err)
  }
}

const openDetails = (pkg) => {
    currentPackage.value = { ...pkg }
    isViewingDetails.value = true
}

const openBooking = (pkg) => {
    currentPackage.value = { ...pkg }
    bookingForm.value = {
        companions: 1,
        duration: pkg.duration_days
    }
    isBookingPackage.value = true
}

const confirmBooking = async () => {
    try {
        // تأكدي أن البيانات (Payload) جاهزة كما اتفقنا سابقاً
        const payload = {
            user_id: authStore.user?.id,
            package_id: currentPackage.value.id,
            trip_id: currentPackage.value.trip_id || 1,
            total_price: currentPackage.value.price,
            pay_method: 'CASH',
            status: 'PENDING'
        };

        // --- هذا هو الكود الذي سألتِ عنه ---
        const response = await api.post('/bookings', payload, {
            headers: {
                // ضروري جداً ليعرف الباك إند أنكِ "معتمر" (Pilgrim)
                'Authorization': `Bearer ${authStore.token}` 
            }
        });
        // ----------------------------------

        isBookingPackage.value = false;
        toastStore.addToast('تم إرسال طلب الحجز بنجاح', 'success');
        
    } catch (err) {
        console.error('Booking failed:', err.response?.data);
        toastStore.addToast('فشل في عملية الحجز، تأكدي من الصلاحيات', 'error');
    }
}
</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-medium text-[#3E2723] tracking-tight">
            {{ authStore.isAdmin || authStore.isSupervisor ? 'إدارة الباقات والخدمات' : 'الباقات المتاحة' }}
        </h1>
        <p class="text-[#8D6E63] font-normal text-sm mt-2 flex items-center gap-2">
            <Package class="h-4 w-4 text-[#D4AF37]" />
            {{ authStore.isAdmin || authStore.isSupervisor ? 'تصميم وتعديل برامج الرحلات الإيمانية' : 'اكتشف باقاتنا المختارة بعناية لرحلتك الإيمانية' }}
        </p>
      </div>

      <Button 
        v-if="authStore.isAdmin"
        @click="openAddDialog"
        class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 px-8 shadow-xl font-medium text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
      >
        <Plus class="h-6 w-6" />
        إضافة باقة جديدة
      </Button>
    </div>

    <!-- MAIN CARD -->
    <Card class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden text-right">
      <CardHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/20">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 px-1">
            <div class="relative flex-1 max-w-md">
                <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988]" />
                <Input 
                    v-model="searchQuery"
                    placeholder="بحث عن باقة..." 
                    class="h-12 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-sm font-bold shadow-sm"
                />
            </div>
            <div class="flex items-center gap-4">
                <Badge variant="outline" class="h-10 px-4 border-[#E6D2B5]/60 text-[#3E2723] font-medium">
                    {{ authStore.isAdmin || authStore.isSupervisor ? 'إجمالي الباقات:' : 'الباقات المتوفرة:' }} {{ packages.length }}
                </Badge>
            </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">
        <div class="overflow-x-auto">
            <Table>
                <TableHeader class="bg-[#3E2723]/5">
                    <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
                        <TableHead class="text-right py-6 font-medium text-[#3E2723] pr-10">اسم الباقة</TableHead>
                        <TableHead class="text-right font-medium text-[#3E2723]">السعر</TableHead>
                        <TableHead class="text-right font-medium text-[#3E2723]">المدة</TableHead>
                        <TableHead class="text-right font-medium text-[#3E2723]">الحالة</TableHead>
                        <TableHead class="text-center font-medium text-[#3E2723] pl-10">الخيارات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="pkg in filteredPackages" :key="pkg.id || pkg.package_id" class="border-[#E6D2B5]/10 hover:bg-[#E6D2B5]/5 transition-colors">
                        <TableCell class="py-10 pr-10 align-top max-w-[300px]">
                            <div class="flex flex-col gap-2">
                                <span class="font-medium text-[#3E2723] text-xl">{{ pkg.package_name }}</span>
                                <span class="text-xs text-[#8D6E63] font-normal line-clamp-2">{{ pkg.description }}</span>
                                <div class="flex flex-wrap gap-1 mt-2">
                                    <span v-for="service in (Array.isArray(pkg.services) ? pkg.services : (pkg.services || '').split('،'))" :key="String(service)" class="text-[10px] bg-white/60 px-2 py-0.5 rounded-lg border border-[#E6D2B5]/40 text-[#D4AF37] font-medium">
                                        {{ String(service).trim() }}
                                    </span>
                                </div>
                            </div>
                        </TableCell>
                        <TableCell>
                            <div class="flex flex-col">
                                <span class="text-2xl font-medium text-[#3E2723]">{{ pkg.price }}</span>
                                <span class="text-[10px] text-[#C3A988] font-medium">ريال سعودي</span>
                            </div>
                        </TableCell>
                        <TableCell>
                            <div class="flex items-center gap-2 text-[#8D6E63] font-bold">
                                <Clock class="h-4 w-4 text-[#D4AF37]" />
                                {{ pkg.duration_days }}
                            </div>
                        </TableCell>
                         <TableCell>
                              <Badge :variant="pkg.is_active ? 'success' : 'outline'" class="min-w-[80px] justify-center h-8 rounded-xl font-medium shadow-sm">
                                 {{ pkg.is_active ? 'نشطة' : 'متوقفة' }}
                             </Badge>
                         </TableCell>
                        <TableCell class="text-center pl-10">
                            <!-- ADMIN / SUPERVISOR ACTIONS -->
                            <DropdownMenu v-if="authStore.isAdmin || authStore.isSupervisor">
                                <DropdownMenuTrigger as-child>
                                    <Button variant="ghost" size="icon" class="h-12 w-12 p-0 rounded-2xl hover:bg-[#E6D2B5]/30 group/btn transition-all">
                                        <MoreVertical class="h-6 w-6 text-[#3E2723] group-hover/btn:scale-110 transition-transform" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" class="w-56 p-2 rounded-2xl border-[#E6D2B5]/40 bg-white/95 backdrop-blur-xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                                    <DropdownMenuItem @click="openDetails(pkg)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5 transition-colors group/item">
                                        <div class="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center group-hover/item:bg-blue-100 transition-colors">
                                            <InfoIcon class="h-4 w-4 text-blue-500" />
                                        </div>
                                        <div class="flex flex-col">
                                             <span class="text-sm font-medium text-[#3E2723]">عرض التفاصيل</span>
                                            <span class="text-[10px] text-[#8D6E63] font-bold">باقة وخدمات كاملة</span>
                                        </div>
                                    </DropdownMenuItem>
                                    
                                    <DropdownMenuSeparator class="my-2 bg-[#E6D2B5]/20" />

                                    <DropdownMenuItem @click="openEditDialog(pkg)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5 transition-colors group/item">
                                        <div class="h-8 w-8 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center group-hover/item:bg-[#D4AF37]/20 transition-colors">
                                            <Edit2 class="h-4 w-4 text-[#D4AF37]" />
                                        </div>
                                        <div class="flex flex-col">
                                            <span class="text-sm font-black text-[#3E2723]">تعديل البيانات</span>
                                            <span class="text-[10px] text-[#8D6E63] font-bold">تحديث تفاصيل الباقة</span>
                                        </div>
                                    </DropdownMenuItem>
                                    
                                    <DropdownMenuSeparator v-if="authStore.isAdmin" class="my-2 bg-[#E6D2B5]/20" />
                                    
                                    <DropdownMenuItem v-if="authStore.isAdmin" @click="confirmDelete(pkg)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-red-50 transition-colors group/delete">
                                        <div class="h-8 w-8 rounded-lg bg-red-50 flex items-center justify-center group-hover/delete:bg-red-100 transition-colors">
                                            <Trash2 class="h-4 w-4 text-red-500" />
                                        </div>
                                        <div class="flex flex-col">
                                            <span class="text-sm font-black text-red-600">حذف الباقة</span>
                                            <span class="text-[10px] text-red-400 font-bold">إزالة نهائية من النظام</span>
                                        </div>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <!-- USER / GUEST ACTIONS -->
                            <div v-else class="flex flex-col gap-2 items-center">
                                <Button @click="openDetails(pkg)" variant="outline" size="sm" class="w-full text-[10px] h-8 rounded-xl font-medium border-[#E6D2B5] text-[#3E2723]">
                                    عرض التفاصيل
                                </Button>
                                <Button v-if="authStore.isPilgrim" @click="openBooking(pkg)" size="sm" class="w-full text-[10px] h-8 rounded-xl font-medium bg-[#3E2723] hover:bg-black text-[#E6D2B5]">
                                    احجز الآن
                                </Button>
                            </div>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
      </CardContent>
    </Card>

    <!-- ADD/EDIT DIALOG -->
    <Dialog v-model:open="isEditing">
        <DialogContent class="max-w-3xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl p-0 overflow-hidden text-right">
            <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg">
                <div class="flex items-center gap-4">
                    <div class="h-14 w-14 rounded-2xl bg-[#D4AF37] flex items-center justify-center shadow-lg">
                        <Package class="h-8 w-8 text-white" />
                    </div>
                    <div>
                        <DialogTitle class="text-3xl font-medium text-[#3E2723]">{{ dialogMode === 'ADD' ? 'إضافة باقة جديدة' : 'تحديث بيانات الباقة' }}</DialogTitle>
                        <DialogDescription class="font-normal text-[#8D6E63] mt-1">{{ dialogMode === 'ADD' ? 'أدخل تفاصيل الخدمات والأسعار للرحلة الجديدة' : 'قم بتعديل محتويات وأسعار الباقة الحالية' }}</DialogDescription>
                    </div>
                </div>
            </DialogHeader>

            <!-- Error Message Display -->
            <div v-if="error" class="mx-10 mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 animate-in fade-in zoom-in-95 duration-300">
                <Trash2 class="h-5 w-5 shrink-0" />
                <div class="text-sm font-bold">
                    <p v-if="typeof error === 'string'">{{ error }}</p>
                    <ul v-else-if="typeof error === 'object'" class="list-disc list-inside">
                        <li v-for="(errs, field) in error" :key="field">
                            {{ field }}: {{ Array.isArray(errs) ? errs.join(', ') : errs }}
                        </li>
                    </ul>
                </div>
            </div>

            <div v-if="currentPackage" class="p-10 space-y-8 max-h-[60vh] overflow-y-auto custom-scroll">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <!-- Package Name -->
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">اسم الباقة الإعلاني</Label>
                        <div class="relative group">
                           <Package class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                           <Input v-model="currentPackage.package_name" placeholder="مثال: باقة البركة المميزة" class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all font-bold" />
                        </div>
                    </div>

                    <!-- Price -->
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">السعر الإجمالي (ريال)</Label>
                        <div class="relative group">
                           <Banknote class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                           <Input v-model.number="currentPackage.price" type="number" placeholder="0.00" class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all font-black text-lg" />
                        </div>
                    </div>

                    <!-- Duration -->
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">مدة البرنامج</Label>
                        <div class="relative group">
                           <Clock class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                           <Input v-model="currentPackage.duration_days" placeholder="مثال: 12 يوم / 11 ليلة" class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all font-bold" />
                        </div>
                    </div>

                    <!-- Status Selection -->
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">حالة العرض</Label>
                        <select v-model="currentPackage.is_active" class="flex h-14 w-full items-center justify-between rounded-2xl border border-[#E6D2B5]/60 bg-white px-4 py-2 text-sm font-black text-[#3E2723] shadow-sm focus:ring-4 focus:ring-[#D4AF37]/5 transition-all outline-none">
                            <option :value="true">نشطة ومعروضة</option>
                            <option :value="false">متوقفة حالياً</option>
                        </select>
                    </div>

                    <!-- Accommodation Linking (New Requirement) -->
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">ربط بالفندق (إجباري)</Label>
                        <select v-model="currentPackage.accommodation_id" class="flex h-14 w-full items-center justify-between rounded-2xl border border-[#E6D2B5]/60 bg-white px-4 py-2 text-sm font-black text-[#3E2723] shadow-sm focus:ring-4 focus:ring-[#D4AF37]/5 transition-all outline-none">
                            <option :value="null" disabled>--- اختر الفندق ---</option>
                            <option v-for="hotel in hotelsStore.hotels" :key="hotel.id" :value="hotel.id">{{ hotel.hotel_name }} - {{ hotel.city }}</option>
                        </select>
                    </div>

                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">نوع الغرفة المخصص</Label>
                        <select v-model="currentPackage.room_type" :disabled="!currentPackage.accommodation_id" class="flex h-14 w-full items-center justify-between rounded-2xl border border-[#E6D2B5]/60 bg-white px-4 py-2 text-sm font-black text-[#3E2723] shadow-sm focus:ring-4 focus:ring-[#D4AF37]/5 transition-all outline-none disabled:opacity-50">
                            <option value="" disabled>--- اختر نوع الغرفة ---</option>
                            <option v-for="room in availableRooms" :key="room.id" :value="room.room_type">{{ room.room_type }} (السعر الأساسي: {{ room.price_per_night }})</option>
                        </select>
                    </div>
                </div>

                <!-- Description -->
                <div class="space-y-3">
                    <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">وصف تفصيلي للبرنامج</Label>
                    <Textarea v-model="currentPackage.description" placeholder="اكتب تفاصيل الإقامة والمرافق..." class="min-h-[120px] rounded-2xl border-[#E6D2B5]/60 bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all font-bold p-4 leading-relaxed" />
                </div>

                <!-- Features (Services) -->
                <div class="space-y-3">
                    <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">المميزات والخدمات (افصل بينها بفاصلة)</Label>
                    <div class="relative group">
                       <ListChecks class="absolute right-4 top-4 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                       <Textarea v-model="currentPackage.services" placeholder="مثال: سكن 5 نجوم، مواصلات VIP، مرشد ديني..." class="min-h-[100px] pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all font-bold p-4 shadow-inner" />
                    </div>
                </div>

                <!-- Cancel Policy (Add/Edit) -->
                <div class="space-y-3">
                    <Label class="font-black text-[#3E2723] text-xs uppercase pr-2 tracking-tighter">سياسة الإلغاء</Label>
                    <Textarea v-model="currentPackage.cancel_policy" placeholder="اكتب شروط وسياسة الإلغاء هنا..." class="min-h-[100px] rounded-2xl border-[#E6D2B5]/60 bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all font-bold p-4 shadow-inner" />
                </div>
            </div>

            <DialogFooter class="p-10 border-t border-[#E6D2B5]/10 bg-white/40 gap-4 sm:justify-center">
                <Button variant="outline" @click="isEditing = false" class="min-w-[150px] rounded-2xl h-14 font-black border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/20 transition-all duration-300">
                    إلغاء التعديل
                </Button>
                <Button @click="savePackage" class="min-w-[200px] rounded-2xl h-14 font-black bg-[#3E2723] hover:bg-black text-[#E6D2B5] shadow-[0_10px_25px_rgba(62,39,35,0.3)] transition-all hover:scale-105 active:scale-95">
                    {{ dialogMode === 'ADD' ? 'تأكيد الإضافة' : 'حفظ التغييرات' }}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- DELETE CONFIRMATION -->
    <AlertDialog v-model:open="isDeleting">
        <AlertDialogContent class="max-w-[350px] bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2rem] shadow-2xl p-0 overflow-hidden text-right border-none">
            <div class="p-8">
                <div class="mx-auto h-16 w-16 bg-red-50 rounded-full flex items-center justify-center mb-6 border border-red-100">
                    <Trash2 class="h-8 w-8 text-red-500" />
                </div>
                <AlertDialogHeader class="flex flex-col items-center text-center">
                    <AlertDialogTitle class="text-xl font-black text-[#3E2723] text-center w-full">حذف الباقة؟</AlertDialogTitle>
                    <AlertDialogDescription class="text-center font-bold text-[#8D6E63] mt-4 leading-relaxed text-xs">
                        سيتم حذف <span class="text-[#3E2723] font-black underline">{{ packageToDelete?.name }}</span> نهائياً.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div class="flex gap-4 mt-8 justify-center flex-row-reverse">
                    <AlertDialogAction @click="deletePackage" class="flex-1 h-12 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black shadow-lg text-xs">
                        حذف نهائي
                    </AlertDialogAction>
                    <AlertDialogCancel @click="isDeleting = false" class="flex-1 h-12 bg-white border-[#E6D2B5] text-[#3E2723] rounded-xl font-black text-xs">
                        تراجع
                    </AlertDialogCancel>
                </div>
            </div>
        </AlertDialogContent>
    </AlertDialog>

    <!-- VIEW DETAILS DIALOG (ALL USERS) -->
    <Dialog v-model:open="isViewingDetails">
        <DialogContent class="max-w-2xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl p-0 overflow-hidden text-right">
            <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg">
                <div class="flex items-center gap-4">
                    <div class="h-14 w-14 rounded-2xl bg-[#3E2723] flex items-center justify-center shadow-lg">
                        <Package class="h-8 w-8 text-[#D4AF37]" />
                    </div>
                    <div>
                        <DialogTitle class="text-2xl font-black text-[#3E2723]">{{ currentPackage?.package_name }}</DialogTitle>
                        <DialogDescription class="font-bold text-[#8D6E63] mt-1">عرض تفاصيل البرنامج والخدمات المتاحة</DialogDescription>
                    </div>
                </div>
            </DialogHeader>

            <div v-if="currentPackage" class="p-10 space-y-6">
                <div class="grid grid-cols-2 gap-6">
                    <Card class="bg-white/40 border-[#E6D2B5]/20 p-4 rounded-[2rem]">
                        <Label class="text-[10px] font-medium text-[#C3A988] uppercase mb-1 block">السعر</Label>
                        <p class="text-2xl font-medium text-[#3E2723]">{{ currentPackage.price }} <span class="text-xs">ر.س</span></p>
                    </Card>
                    <Card class="bg-white/40 border-[#E6D2B5]/20 p-4 rounded-[2rem]">
                        <Label class="text-[10px] font-medium text-[#C3A988] uppercase mb-1 block">المدة</Label>
                        <p class="text-lg font-medium text-[#3E2723]">{{ currentPackage.duration_days }}</p>
                    </Card>
                    
                    <Card v-if="currentPackage.accommodation_id" class="col-span-2 bg-white/40 border-[#E6D2B5]/20 p-4 rounded-[2rem] flex items-center justify-between">
                        <div>
                             <Label class="text-[10px] font-medium text-[#C3A988] uppercase mb-1 block">الفندق</Label>
                             <p class="text-sm font-medium text-[#3E2723]">
                                {{ currentPackage.hotel_details?.hotel_name || 'غير محدد' }}
                             </p>
                        </div>
                         <div class="text-left">
                             <Label class="text-[10px] font-medium text-[#C3A988] uppercase mb-1 block">نوع الغرفة</Label>
                             <p class="text-sm font-medium text-[#3E2723]">{{ currentPackage.room_type || 'غير محدد' }}</p>
                        </div>
                    </Card>
                </div>
                
                <div class="space-y-2">
                    <Label class="text-[10px] font-medium text-[#C3A988] uppercase pr-2">وصف البرنامج</Label>
                    <div class="p-6 bg-white/20 rounded-[2rem] border border-[#E6D2B5]/20 text-[#3E2723] font-normal leading-relaxed shadow-inner">
                        {{ currentPackage.description }}
                    </div>
                </div>

                <div class="space-y-2">
                    <Label class="text-[10px] font-medium text-[#C3A988] uppercase pr-2">المميزات والخدمات</Label>
                    <div class="flex flex-wrap gap-2">
                        <Badge v-for="service in (Array.isArray(currentPackage?.services) ? currentPackage.services : (currentPackage?.services || '').split('،'))" :key="String(service)" class="bg-white px-4 py-2 rounded-xl border border-[#E6D2B5]/40 text-[#D4AF37] font-medium text-xs shadow-sm">
                            <CheckCircle class="h-3 w-3 ml-2" /> {{ String(service).trim() }}
                        </Badge>
                    </div>
                </div>

                <div v-if="currentPackage.cancel_policy" class="space-y-2">
                    <Label class="text-[10px] font-medium text-[#C3A988] uppercase pr-2">سياسة الإلغاء</Label>
                    <div class="p-4 bg-red-50/50 rounded-2xl border border-red-100 text-[#3E2723] text-xs font-normal leading-relaxed">
                        {{ currentPackage.cancel_policy }}
                    </div>
                </div>
            </div>

            <DialogFooter class="p-8 border-t border-[#E6D2B5]/10 bg-white/40 gap-4 sm:justify-center">
                <Button v-if="authStore.isPilgrim" @click="openBooking(currentPackage)" class="min-w-[200px] h-14 bg-[#3E2723] text-[#E6D2B5] rounded-2xl font-medium shadow-xl hover:scale-105 transition-all">
                    احجز الآن
                </Button>
                <Button variant="outline" @click="isViewingDetails = false" class="min-w-[150px] h-14 border-[#E6D2B5] text-[#3E2723] rounded-2xl font-medium">
                    إغلاق
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- BOOKING DIALOG (USER ONLY) -->
    <Dialog v-model:open="isBookingPackage">
        <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#D4AF37]/5">
                <DialogTitle class="text-2xl font-medium text-[#3E2723] text-center w-full">تأكيد الحجز</DialogTitle>
                <DialogDescription class="font-normal text-[#8D6E63] mt-1 text-center w-full">يرجى إدخال بيانات المرافقين والمدة المفضلة</DialogDescription>
            </DialogHeader>

            <div class="p-8 space-y-6">
                <div class="p-4 bg-white/80 rounded-2xl border border-[#D4AF37]/20 shadow-sm">
                    <p class="text-[10px] font-black text-[#C3A988] mb-1">باقة</p>
                    <p class="font-black text-[#3E2723]">{{ currentPackage?.package_name }}</p>
                </div>

                <div class="space-y-2">
                    <Label class="font-black text-[#3E2723]">عدد المرافقين</Label>
                    <Input v-model.number="bookingForm.companions" type="number" class="h-12 rounded-xl" />
                </div>
                
                <div class="space-y-2">
                    <Label class="font-black text-[#3E2723]">المدة المفضلة</Label>
                    <Input v-model="bookingForm.duration" class="h-12 rounded-xl" />
                </div>
            </div>

            <DialogFooter class="p-8 border-t border-[#E6D2B5]/10 bg-white/40 gap-3 justify-center">
                <Button variant="outline" @click="isBookingPackage = false" class="flex-1 h-12 rounded-xl font-medium border-[#E6D2B5]">إلغاء</Button>
                <Button @click="confirmBooking" class="flex-1 h-12 bg-[#3E2723] text-[#E6D2B5] font-medium rounded-xl shadow-lg">تأكيد الحجز</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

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

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }

.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
</style>
