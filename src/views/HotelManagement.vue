<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useHotelsStore } from '@/stores/hotels'

const authStore = useAuthStore()
const hotelsStore = useHotelsStore()
const { hotels } = storeToRefs(hotelsStore)

onMounted(() => {
  hotelsStore.fetchHotels()
})

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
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
  Building2, 
  MapPin, 
  Star, 
  Mail, 
  Phone, 
  Bed, 
  Users, 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2,
  ChevronLeft,
  DollarSign,
  Hotel
} from 'lucide-vue-next'

const searchQuery = ref('')
const filteredHotels = computed(() => {
  const allHotels = hotels.value || []
  return allHotels.filter(h => 
    (h.hotel_name || '').includes(searchQuery.value) || 
    (h.city || '').includes(searchQuery.value)
  )
})

const isHotelEditing = ref(false)
const isHotelDeleting = ref(false)
const isRoomEditing = ref(false)
const isRoomDeleting = ref(false)
const hotelDialogMode = ref('ADD') 
const currentHotel = ref(null)
const hotelToDelete = ref(null)
const roomToDelete = ref(null)

const currentRoom = ref({ room_type: '', capacity: 1, price: 0, floor: '', room_number: '', accommodation_id: null, status: 'AVAILABLE' })
const activeHotelForRoom = ref(null)

const openAddHotel = () => {
  hotelDialogMode.value = 'ADD'
  currentHotel.value = {
    hotel_name: '',
    city: '',
    start: 5,
    email: '',
    phone: '',
    capacity: null,
    rooms: []
  }
  isHotelEditing.value = true
}

const openEditHotel = (hotel) => {
  hotelDialogMode.value = 'EDIT'
  // Create a reactive copy of the hotel data using spread operator
  currentHotel.value = { ...hotel }
  console.log('Editing Hotel Data:', currentHotel.value)
  isHotelEditing.value = true
}

const confirmDeleteHotel = (hotel) => {
  hotelToDelete.value = hotel
  isHotelDeleting.value = true
}

const saveHotel = async () => {
    try {
        console.log('[Hotel Management] Saving hotel with keys: hotel_name, city, start, email, phone, capacity');
        if (hotelDialogMode.value === 'ADD') {
            await hotelsStore.addHotel(currentHotel.value)
        } else {
            await hotelsStore.updateHotel(currentHotel.value.accommodation_id, currentHotel.value)
        }
        isHotelEditing.value = false
        hotelsStore.error = null // Clear any previous errors on success
    } catch (err) {
        console.error('[Hotel Management] Save operation failed:', err)
    }
}

const deleteHotel = async () => {
  try {
    if (hotelToDelete.value) {
      await hotelsStore.deleteHotel(hotelToDelete.value.accommodation_id)
      isHotelDeleting.value = false
      hotelToDelete.value = null
    }
  } catch (err) {
    console.error('Delete failed:', err)
  }
}

const addRoom = (hotel) => {
  activeHotelForRoom.value = hotel
  currentRoom.value = { 
    room_type: '', 
    capacity: 1, 
    price: 0, 
    floor: '', 
    room_number: '', 
    accommodation_id: hotel.accommodation_id,
    status: 'AVAILABLE'
  }
  isRoomEditing.value = true
}

const openEditRoom = (hotel, room) => {
  activeHotelForRoom.value = hotel
  currentRoom.value = { 
    ...room, 
    accommodation_id: hotel.accommodation_id,
    status: room.status || 'AVAILABLE'
  }
  isRoomEditing.value = true
}

const saveRoom = async () => {
  try {
    if (currentRoom.value.id) {
        await hotelsStore.updateRoom(currentRoom.value.id, currentRoom.value)
    } else {
        await hotelsStore.addRoom(currentRoom.value)
    }
    isRoomEditing.value = false
  } catch (err) {
    console.error('Room save failed:', err)
  }
}

const deleteRoom = (hotel, room) => {
  roomToDelete.value = { hotel, room }
  isRoomDeleting.value = true
}

const confirmDeleteRoom = async () => {
    if (!roomToDelete.value) return
    
    try {
        await hotelsStore.deleteRoom(roomToDelete.value.room.id)
        isRoomDeleting.value = false
        roomToDelete.value = null
    } catch (err) {
        console.error('Room deletion failed:', err)
    }
}

</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">إدارة الفنادق والغرف</h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <Building2 class="h-4 w-4 text-[#D4AF37]" />
            تنظيم بيانات الإقامة والوحدات الفندقية
        </p>
      </div>

      <Button 
        v-if="authStore.isAdmin || authStore.isSupervisor"
        @click="openAddHotel"
        class="bg-[#D4AF37] hover:bg-[#B59124] text-white rounded-2xl h-14 px-8 shadow-xl font-black text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
      >
        <Plus class="h-6 w-6" />
        إضافة فندق جديد
      </Button>
    </div>

    <!-- SEARCH -->
    <div class="space-y-6">
        <!-- GLOBAL ERROR ALERT -->
        <div v-if="hotelsStore.error" class="p-6 bg-red-50 border border-red-200 rounded-3xl flex items-center gap-4 text-red-600 animate-in fade-in slide-in-from-top-4 duration-500 shadow-lg">
            <Trash2 class="h-8 w-8 shrink-0 opacity-50" />
            <div class="flex-1">
                <p class="font-black text-sm">خطأ في الاتصال بالنظام (Backend Error)</p>
                <p class="text-xs font-bold opacity-80 mt-1">{{ hotelsStore.error }}</p>
            </div>
            <Button @click="hotelsStore.fetchHotels" variant="outline" size="sm" class="border-red-200 text-red-700 hover:bg-red-100 font-black rounded-xl">
                إعادة المحاولة
            </Button>
        </div>

        <div class="relative max-w-xl">
            <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988]" />
            <Input 
                v-model="searchQuery"
                placeholder="بحث عن فندق أو موقع..." 
                class="h-14 pr-12 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-md font-bold shadow-lg shadow-[#E6D2B5]/10"
            />
        </div>
    </div>

    <!-- LOADING STATE -->
    <div v-if="hotelsStore.isLoading && hotelsStore.hotels.length === 0" class="flex flex-col items-center justify-center py-20 space-y-4">
        <div class="h-12 w-12 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
        <p class="text-[#8D6E63] font-black italic">جاري تحميل البيانات...</p>
    </div>

    <!-- EMPTY STATE -->
    <div v-else-if="filteredHotels.length === 0" class="flex flex-col items-center justify-center py-20 bg-white/30 rounded-[3rem] border-2 border-dashed border-[#E6D2B5]/40 animate-in fade-in zoom-in duration-700">
        <Building2 class="h-20 w-20 text-[#E6D2B5] mb-6 opacity-40" />
        <h3 class="text-2xl font-black text-[#3E2723]">لا توجد فنادق متاحة حالياً</h3>
        <p class="text-[#8D6E63] font-bold mt-2">يمكنك البدء بإضافة أول فندق للنظام</p>
        <Button @click="openAddHotel" variant="outline" class="mt-8 rounded-xl border-[#D4AF37] text-[#3E2723] hover:bg-[#D4AF37] hover:text-white font-black">
            إضافة فندق
        </Button>
    </div>

    <!-- HOTELS LIST -->
    <div v-else class="grid grid-cols-1 gap-10">
      <Card v-for="hotel in filteredHotels" :key="hotel.accommodation_id" class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden group hover:shadow-[0_40px_80px_rgba(62,39,35,0.08)] transition-all duration-700">
        <div class="flex flex-col lg:flex-row">
          <!-- Hotel Info Side -->
          <div class="lg:w-1/3 bg-gradient-to-br from-[#3E2723] to-[#1A1613] p-10 text-white flex flex-col justify-between relative">
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none"></div>
            <div class="relative z-10 space-y-6">
              <div class="flex justify-between items-start">
                <div class="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20">
                  <Hotel class="h-8 w-8 text-[#D4AF37]" />
                </div>
                <!-- Actions for Admin/Supervisor -->
                <DropdownMenu v-if="authStore.isAdmin || authStore.isSupervisor">
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon" class="text-white hover:bg-white/20 rounded-xl">
                      <MoreVertical class="h-6 w-6" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" class="w-56 p-2 rounded-2xl border-[#E6D2B5]/40 bg-white/95 backdrop-blur-xl shadow-2xl">
                    <DropdownMenuItem @click="openEditHotel(hotel)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5">
                      <Edit2 class="h-4 w-4 text-[#D4AF37]" />
                      <span class="font-black">تعديل الملف</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator v-if="authStore.user?.role === 'ADMIN'" class="my-2 bg-[#E6D2B5]/20" />
                    <DropdownMenuItem v-if="authStore.user?.role === 'ADMIN'" @click="confirmDeleteHotel(hotel)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-red-50 text-red-600">
                      <Trash2 class="h-4 w-4" />
                      <span class="font-black">حذف الفندق</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div class="space-y-4">
                <div class="flex items-center gap-1">
                  <Star v-for="i in hotel.start" :key="i" class="h-5 w-5 fill-[#D4AF37] text-[#D4AF37]" />
                </div>
                <h2 class="text-3xl font-black leading-tight">{{ hotel.hotel_name }}</h2>
                <div class="flex items-center gap-2 text-[#E6D2B5]/80 font-bold text-sm">
                  <MapPin class="h-4 w-4 flex-shrink-0" />
                  {{ hotel.city }}
                </div>
              </div>
            </div>

            <div class="relative z-10 mt-10 pt-8 border-t border-white/10 space-y-4">
              <div class="flex items-center gap-3 text-sm font-bold opacity-80">
                <Mail class="h-4 w-4 text-[#D4AF37]" />
                {{ hotel.email }}
              </div>
              <div class="flex items-center gap-3 text-sm font-bold opacity-80" dir="ltr">
                {{ hotel.phone }}
                <Phone class="h-4 w-4 text-[#D4AF37]" />
              </div>
            </div>
          </div>

          <!-- Rooms Table Side -->
          <div class="lg:w-2/3 p-10 flex flex-col justify-between overflow-hidden">
            <div>
              <div class="flex items-center justify-between mb-8">
                <h3 class="text-2xl font-black text-[#3E2723] flex items-center gap-3">
                  <Bed class="h-7 w-7 text-[#D4AF37]" />
                  قائمة الغرف المتاحة
                </h3>
                <Button 
                    v-if="authStore.isAdmin || authStore.isSupervisor" 
                    variant="outline" 
                    @click="addRoom(hotel)"
                    class="rounded-xl border-[#E6D2B5] font-black hover:bg-[#E6D2B5]/20"
                >
                    <Plus class="h-4 w-4 ml-2" />
                    إضافة غرفة
                </Button>
              </div>

              <div class="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
                      <TableHead class="text-right py-4 font-black">رقم الغرفة</TableHead>
                      <TableHead class="text-right font-black">نوع الغرفة</TableHead>
                      <TableHead class="text-right font-black">الطابق</TableHead>
                      <TableHead class="text-right font-black">السعة (أشخاص)</TableHead>
                      <TableHead class="text-right font-black">الحالة</TableHead>
                      <TableHead class="text-right font-black">السعر الليلة</TableHead>
                      <TableHead v-if="authStore.isAdmin || authStore.isSupervisor" class="text-center font-black">خيارات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow v-for="room in hotel.rooms" :key="room.id" class="border-[#E6D2B5]/10 hover:bg-[#E6D2B5]/5 transition-colors">
                      <TableCell class="py-5">
                        <span class="font-black text-[#D4AF37]">{{ room.room_number || '—' }}</span>
                      </TableCell>
                      <TableCell class="py-5">
                        <span class="font-black text-[#3E2723]">{{ room.room_type }}</span>
                      </TableCell>
                      <TableCell>
                        <span class="font-bold text-[#8D6E63] italic">{{ room.floor || '—' }}</span>
                      </TableCell>
                      <TableCell>
                        <div class="flex items-center gap-2 font-bold text-[#8D6E63]">
                          <Users class="h-4 w-4 text-[#D4AF37]" />
                          {{ room.capacity }} أشخاص
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge :class="[
                          'font-black rounded-lg text-[10px] px-3 py-1',
                          room.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' :
                          room.status === 'OCCUPIED' ? 'bg-blue-100 text-blue-700' :
                          room.status === 'MAINTENANCE' ? 'bg-orange-100 text-orange-700' :
                          room.status === 'CLEANING' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                        ]">
                          {{ 
                            room.status === 'AVAILABLE' ? 'متاح' :
                            room.status === 'OCCUPIED' ? 'مشغول' :
                            room.status === 'MAINTENANCE' ? 'صيانة' :
                            room.status === 'CLEANING' ? 'تنظيف' : (room.status || 'متاح')
                          }}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div class="flex flex-col">
                          <span class="text-lg font-black text-[#3E2723]">{{ room.price }} ر.س</span>
                          <span class="text-[10px] text-[#C3A988] font-black uppercase">سعر شامل الضريبة</span>
                        </div>
                      </TableCell>
                      <TableCell v-if="authStore.isAdmin || authStore.isSupervisor" class="text-center">
                        <div v-if="authStore.isAdmin || authStore.isSupervisor" class="flex items-center justify-center gap-1">
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                @click="openEditRoom(hotel, room)" 
                                class="text-[#C3A988] hover:text-[#D4AF37] hover:bg-[#D4AF37]/10 rounded-lg text-xs"
                            >
                            <Edit2 class="h-4 w-4" />
                            </Button>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                @click="deleteRoom(hotel, room)" 
                                class="text-[#C3A988] hover:text-red-500 hover:bg-red-50 rounded-lg text-xs"
                            >
                            <Trash2 class="h-4 w-4" />
                            </Button>
                        </div>
                        <span v-else class="text-[#C3A988] text-xs font-bold italic">—</span>
                      </TableCell>
                    </TableRow>
                    <TableRow v-if="hotel.rooms.length === 0">
                        <TableCell colspan="7" class="text-center py-10 text-[#C3A988] font-bold italic">
                            لا توجد غرف مسجلة لهذا الفندق حالياً
                        </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            <div v-if="authStore.user?.role === 'USER'" class="mt-8">
              <Button class="w-full h-14 bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl font-black text-lg transition-transform hover:scale-[1.02] active:scale-[0.98]">
                حجز موعد إقامة في هذا الفندق
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- HOTEL EDIT DIALOG -->
    <Dialog v-model:open="isHotelEditing">
      <DialogContent class="max-w-2xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/40">
          <DialogTitle class="text-3xl font-black text-[#3E2723]">{{ hotelDialogMode === 'ADD' ? 'إضافة فندق جديد' : 'تحديث ملف الفندق' }}</DialogTitle>
          <DialogDescription class="font-bold text-[#8D6E63] mt-2">يرجى إدخال كافة البيانات الرسمية للتواصل والموقع</DialogDescription>
        </DialogHeader>

        <!-- Error Message Display -->
        <div v-if="hotelsStore.error" class="mx-10 mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 animate-in fade-in zoom-in-95 duration-300">
            <Trash2 class="h-5 w-5 shrink-0" />
            <div class="text-sm font-bold">
                <p v-if="typeof hotelsStore.error === 'string'">{{ hotelsStore.error }}</p>
                <ul v-else-if="typeof hotelsStore.error === 'object'" class="list-disc list-inside">
                    <li v-for="(errs, field) in hotelsStore.error" :key="field">
                        {{ field }}: {{ Array.isArray(errs) ? errs.join(', ') : errs }}
                    </li>
                </ul>
            </div>
        </div>

        <div v-if="currentHotel" class="p-10 space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723] mr-1">اسم المنشأة الفندقية</Label>
              <Input v-model="currentHotel.hotel_name" class="h-14 rounded-2xl border-[#E6D2B5]/60" placeholder="مثال: فندق قصر مكة" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723] mr-1">الموقع / العنوان</Label>
              <Input v-model="currentHotel.city" class="h-14 rounded-2xl border-[#E6D2B5]/60" placeholder="المدينة، الحي" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723] mr-1">تصنيف النجوم (Star Rating)</Label>
              <select v-model.number="currentHotel.start" class="w-full h-14 bg-white border-[#E6D2B5]/60 rounded-2xl px-4 font-bold outline-none focus:ring-2 focus:ring-[#D4AF37]/50 transition-all">
                <option :value="5">⭐⭐⭐⭐⭐ 5 نجوم</option>
                <option :value="4">⭐⭐⭐⭐ 4 نجوم</option>
                <option :value="3">⭐⭐⭐ 3 نجوم</option>
                <option :value="2">⭐⭐ 2 نجوم</option>
                <option :value="1">⭐ 1 نجمة</option>
              </select>
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723] mr-1">السعة الاستيعابية</Label>
              <Input v-model.number="currentHotel.capacity" type="number" class="h-14 rounded-2xl border-[#E6D2B5]/60" placeholder="إجمالي عدد الحجاج" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723] mr-1">رقم التواصل</Label>
              <Input v-model="currentHotel.phone" class="h-14 rounded-2xl border-[#E6D2B5]/60" placeholder="+966" dir="ltr" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723] mr-1">البريد الإلكتروني للحجوزات</Label>
              <Input v-model="currentHotel.email" class="h-14 rounded-2xl border-[#E6D2B5]/60" placeholder="hotel@email.com" />
            </div>
          </div>
        </div>

        <DialogFooter class="p-10 border-t border-[#E6D2B5]/10 bg-white/20 gap-4 sm:justify-center">
          <Button variant="outline" @click="isHotelEditing = false" class="min-w-[120px] rounded-2xl h-14 font-black">إلغاء</Button>
          <Button @click="saveHotel" class="min-w-[180px] bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 font-black shadow-xl">حفظ البيانات</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- ROOM EDIT DIALOG -->
    <Dialog v-model:open="isRoomEditing">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10 text-right">
        <DialogHeader>
          <DialogTitle class="text-2xl font-black text-[#3E2723] mb-4">تفاصيل الوحدة السكنية</DialogTitle>
          <DialogDescription class="font-bold text-[#8D6E63]">تحديد البيانات التشغيلية للغرفة وأسعار الإقامة</DialogDescription>
        </DialogHeader>
        <div class="space-y-6">
          <div class="space-y-4">
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">الفندق (Accommodation)</Label>
              <select v-model="currentRoom.accommodation_id" class="w-full h-12 border-[#E6D2B5]/60 rounded-xl font-bold bg-white px-4 outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all">
                <option v-for="h in hotels" :key="h.accommodation_id" :value="h.accommodation_id">
                  {{ h.hotel_name }}
                </option>
              </select>
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">نوع الغرفة</Label>
              <Input v-model="currentRoom.room_type" placeholder="مزدوجة، جناح، ثلاثية..." class="h-12 border-[#E6D2B5]/60 rounded-xl font-bold" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">السعة القصوى</Label>
              <Input v-model.number="currentRoom.capacity" type="number" class="h-12 border-[#E6D2B5]/60 rounded-xl font-bold" placeholder="عدد الأشخاص" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">رقم الغرفة</Label>
              <Input v-model="currentRoom.room_number" placeholder="مثال: 101، A5..." class="h-12 border-[#E6D2B5]/60 rounded-xl font-bold" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">الطابق (Floor)</Label>
              <Input v-model="currentRoom.floor" placeholder="رقم الطابق..." class="h-12 border-[#E6D2B5]/60 rounded-xl font-bold" />
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">حالة الغرفة</Label>
              <select v-model="currentRoom.status" class="w-full h-12 border-[#E6D2B5]/60 rounded-xl font-bold bg-white px-4 outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all">
                <option value="AVAILABLE">متاح (AVAILABLE)</option>
                <option value="OCCUPIED">مشغول (OCCUPIED)</option>
                <option value="MAINTENANCE">صيانة (MAINTENANCE)</option>
                <option value="CLEANING">تنظيف (CLEANING)</option>
              </select>
            </div>
            <div class="space-y-2">
              <Label class="font-black text-[#3E2723]">السعر لليلة (ر.س)</Label>
              <Input v-model.number="currentRoom.price" type="number" class="h-12 border-[#E6D2B5]/60 rounded-xl font-bold font-mono" />
            </div>
          </div>
        </div>
        <DialogFooter class="mt-8 gap-3 sm:justify-center">
            <Button variant="ghost" @click="isRoomEditing = false" class="font-black rounded-xl">تراجع</Button>
            <Button @click="saveRoom" class="bg-[#D4AF37] hover:bg-[#B59124] text-white font-black rounded-xl h-12 px-8">حفظ الغرفة</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- DELETE HOTEL ALERT -->
    <AlertDialog v-model:open="isHotelDeleting">
      <AlertDialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10 text-right">
        <AlertDialogHeader>
          <AlertDialogTitle class="text-2xl font-black text-[#3E2723]">هل أنت متأكد من الحذف؟</AlertDialogTitle>
          <AlertDialogDescription class="font-bold text-[#8D6E63] mt-4 leading-relaxed">
            سيتم إزالة <span class="font-black text-[#3E2723]">"{{ hotelToDelete?.hotel_name }}"</span> وكافة بيانات الغرف التابعة له بشكل نهائي.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div class="flex gap-4 mt-10 justify-center">
            <AlertDialogCancel class="min-w-[120px] rounded-xl font-black border-[#E6D2B5]">إلغاء</AlertDialogCancel>
            <AlertDialogAction @click="deleteHotel" class="min-w-[120px] bg-red-600 hover:bg-red-700 text-white rounded-xl font-black">تأكيد الحذف</AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>

    <!-- DELETE ROOM ALERT -->
    <AlertDialog v-model:open="isRoomDeleting">
      <AlertDialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10 text-right">
        <AlertDialogHeader>
          <AlertDialogTitle class="text-2xl font-black text-[#3E2723]">تأكيد حذف الغرفة</AlertDialogTitle>
          <AlertDialogDescription class="font-bold text-[#8D6E63] mt-4 leading-relaxed">
            هل أنت متأكد من رغبتك في حذف الغرفة رقم <span class="font-black text-[#D4AF37]">{{ roomToDelete?.room.room_number }}</span>؟ 
            هذا الإجراء لا يمكن التراجع عنه.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div class="flex gap-4 mt-10 justify-center">
            <AlertDialogCancel class="min-w-[120px] rounded-xl font-black border-[#E6D2B5]">تراجع</AlertDialogCancel>
            <AlertDialogAction @click="confirmDeleteRoom" class="min-w-[120px] bg-red-600 hover:bg-red-700 text-white rounded-xl font-black">تأكيد الحذف</AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>

  </div>
</template>

<style scoped>
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }

.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
</style>