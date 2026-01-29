<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useHousingStore } from '@/stores/housing'
import { useRoute } from 'vue-router'

const route = useRoute()
const authStore = useAuthStore()
const housingStore = useHousingStore()
const { housingData, assignments } = storeToRefs(housingStore)

const selectedTripId = ref(route.params.tripId || null)

onMounted(() => {
  housingStore.fetchRoomAssignments() // Holistic view
  if (selectedTripId.value) {
    housingStore.fetchTripHousing(selectedTripId.value)
  }
})

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
  Building2, 
  Users, 
  Bed, 
  MapPin,
  User,
  Home,
  Search
} from 'lucide-vue-next'

const searchQuery = ref('')
const filteredHousing = computed(() => {
  const flatAssignments = []

  // 1. Process Flat Assignments (from RoomAssignmentController)
  if (assignments.value && assignments.value.length > 0) {
      assignments.value.forEach(ass => {
          flatAssignments.push({
              id: ass.id,
              hotel_name: ass.accommodation?.hotel_name || ass.hotel_name || 'غير محدد',
              hotel_location: ass.accommodation?.city || ass.hotel_location || '',
              room_number: ass.room?.room_number || ass.room_number,
              room_type: ass.room?.room_type || ass.room_type,
              capacity: ass.room?.capacity || ass.capacity,
              price: ass.room?.price || ass.price || 0,
              pilgrim_name: ass.pilgrim?.name || ass.pilgrim_name || 'غير محدد',
              status: ass.status || 'CONFIRMED'
          })
      })
  }

  // 2. Process Nested Data (Legacy/Trip Specific)
  const allHotels = housingData.value || []
  allHotels.forEach(hotel => {
    const rooms = hotel.rooms || []
    rooms.forEach(room => {
        const pilgrims = room.pilgrims || []
        pilgrims.forEach(pilgrim => {
            // Avoid duplicates if both lists present
            if (!flatAssignments.some(fa => fa.id === pilgrim.id)) {
                flatAssignments.push({
                    id: pilgrim.id,
                    hotel_name: hotel.hotel_name || hotel.name,
                    hotel_location: hotel.location || hotel.hotel_location || hotel.city || '',
                    room_number: room.room_number,
                    room_type: room.room_type,
                    capacity: room.capacity,
                    price: room.price || 0,
                    pilgrim_name: pilgrim.name || pilgrim.pilgrim_name,
                    status: pilgrim.status || 'confirmed'
                })
            }
        })
    })
  })

  // Apply Search Filter
  return flatAssignments.filter(h => 
    (h.pilgrim_name || '').includes(searchQuery.value) || 
    (h.hotel_name || '').includes(searchQuery.value) ||
    (h.room_number || '').toString().includes(searchQuery.value)
  )
})

// Group housing data by hotel
const housingByHotel = computed(() => {
  const grouped = {}
  filteredHousing.value.forEach(housing => {
    const hotelName = housing.hotel_name || 'غير محدد'
    if (!grouped[hotelName]) {
      grouped[hotelName] = {
        hotel_name: hotelName,
        hotel_location: housing.hotel_location || '',
        assignments: []
      }
    }
    grouped[hotelName].assignments.push(housing)
  })
  return Object.values(grouped)
})

const loadTripHousing = () => {
  if (selectedTripId.value) {
    housingStore.fetchTripHousing(selectedTripId.value)
  }
}
</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">مراقبة السكن والإقامة</h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <Home class="h-4 w-4 text-[#D4AF37]" />
            عرض توزيع الحجاج على الغرف والفنادق
        </p>
      </div>
    </div>

    <!-- TRIP SELECTOR & SEARCH -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="space-y-2">
        <label class="text-sm font-black text-[#3E2723]">رقم الرحلة</label>
        <div class="flex gap-3">
          <Input 
            v-model="selectedTripId"
            type="number"
            placeholder="أدخل رقم الرحلة..." 
            class="h-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-md font-bold shadow-lg"
          />
          <Button 
            @click="loadTripHousing"
            class="bg-[#D4AF37] hover:bg-[#B59124] text-white rounded-2xl h-14 px-8 shadow-xl font-black transition-all hover:scale-105 active:scale-95"
          >
            تحميل
          </Button>
        </div>
      </div>

      <div class="relative">
        <label class="text-sm font-black text-[#3E2723] mb-2 block">بحث</label>
        <Search class="absolute left-4 top-1/2 translate-y-1 h-5 w-5 text-[#C3A988]" />
        <Input 
          v-model="searchQuery"
          placeholder="بحث عن حاج أو فندق أو رقم غرفة..." 
          class="h-14 pl-12 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-md font-bold shadow-lg"
        />
      </div>
    </div>

    <!-- ERROR MESSAGE -->
    <div v-if="housingStore.error" class="p-6 bg-red-50 border border-red-200 rounded-3xl flex items-center gap-4 text-red-600 animate-in fade-in slide-in-from-top-4 duration-500 shadow-lg">
      <Building2 class="h-8 w-8 shrink-0 opacity-50" />
      <div class="flex-1">
        <p class="font-black text-sm">خطأ في تحميل البيانات</p>
        <p class="text-xs font-bold opacity-80 mt-1">{{ housingStore.error }}</p>
      </div>
      <Button @click="loadTripHousing" variant="outline" size="sm" class="border-red-200 text-red-700 hover:bg-red-100 font-black rounded-xl">
        إعادة المحاولة
      </Button>
    </div>

    <!-- HOUSING DATA BY HOTEL -->
    <div v-if="housingByHotel.length > 0" class="space-y-8">
      <Card 
        v-for="hotel in housingByHotel" 
        :key="hotel.hotel_name"
        class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden hover:shadow-[0_40px_80px_rgba(62,39,35,0.08)] transition-all duration-700"
      >
        <CardHeader class="bg-gradient-to-br from-[#3E2723] to-[#1A1613] text-white p-8">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <div class="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20">
                <Building2 class="h-8 w-8 text-[#D4AF37]" />
              </div>
              <div>
                <CardTitle class="text-2xl font-black">{{ hotel.hotel_name }}</CardTitle>
                <p class="text-[#E6D2B5]/80 font-bold text-sm mt-1 flex items-center gap-2">
                  <MapPin class="h-4 w-4" />
                  {{ hotel.hotel_location || 'الموقع غير محدد' }}
                </p>
              </div>
            </div>
            <Badge class="bg-[#D4AF37] text-white font-black text-lg px-6 py-2 rounded-xl">
              {{ hotel.assignments.length }} حاج
            </Badge>
          </div>
        </CardHeader>

        <CardContent class="p-8">
          <Table>
            <TableHeader>
              <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
                <TableHead class="text-right py-4 font-black">اسم الحاج</TableHead>
                <TableHead class="text-right font-black">رقم الغرفة</TableHead>
                <TableHead class="text-right font-black">نوع الغرفة</TableHead>
                <TableHead class="text-right font-black">السعة</TableHead>
                <TableHead class="text-right font-black">الحالة</TableHead>
                <TableHead class="text-[#D4AF37] text-right font-black">تكلفة الإقامة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow 
                v-for="assignment in hotel.assignments" 
                :key="assignment.id"
                class="border-[#E6D2B5]/10 hover:bg-[#E6D2B5]/5 transition-colors"
              >
                <TableCell class="py-5">
                  <div class="flex items-center gap-3">
                    <div class="p-2 bg-[#E6D2B5]/20 rounded-xl">
                      <User class="h-4 w-4 text-[#D4AF37]" />
                    </div>
                    <span class="font-black text-[#3E2723]">{{ assignment.pilgrim_name || 'غير محدد' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex items-center gap-2">
                    <Bed class="h-4 w-4 text-[#D4AF37]" />
                    <span class="font-bold text-[#8D6E63]">{{ assignment.room_number || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="font-bold text-[#8D6E63]">{{ assignment.room_type || 'قياسي' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex items-center gap-2">
                    <Users class="h-4 w-4 text-[#D4AF37]" />
                    <span class="font-bold text-[#8D6E63]">{{ assignment.capacity || 2 }} أشخاص</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge 
                    :class="[
                      'font-black rounded-xl text-[10px] px-3 py-1',
                      assignment.status === 'CONFIRMED' || assignment.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                      assignment.status === 'FINISHED' ? 'bg-blue-100 text-blue-700' :
                      assignment.status === 'CANCELLED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                    ]"
                  >
                    {{ 
                      assignment.status === 'CONFIRMED' || assignment.status === 'confirmed' ? 'مؤكد' :
                      assignment.status === 'FINISHED' ? 'مكتمل' :
                      assignment.status === 'CANCELLED' ? 'ملغي' : 'قيد الانتظار' 
                    }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="font-black text-[#3E2723] text-sm">
                    {{ assignment.price || '-' }} <span class="text-[10px] opacity-60">ر.س</span>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>

    <!-- EMPTY STATE -->
    <div v-else-if="selectedTripId" class="text-center py-20">
      <div class="inline-flex items-center justify-center w-24 h-24 rounded-full bg-[#E6D2B5]/20 mb-6">
        <Home class="h-12 w-12 text-[#C3A988]" />
      </div>
      <h3 class="text-2xl font-black text-[#3E2723] mb-2">لا توجد بيانات سكن</h3>
      <p class="text-[#8D6E63] font-bold">لم يتم تعيين أي حجاج للغرف في هذه الرحلة</p>
    </div>

    <!-- NO TRIP SELECTED -->
    <div v-else class="text-center py-20">
      <div class="inline-flex items-center justify-center w-24 h-24 rounded-full bg-[#E6D2B5]/20 mb-6">
        <Search class="h-12 w-12 text-[#C3A988]" />
      </div>
      <h3 class="text-2xl font-black text-[#3E2723] mb-2">اختر رحلة لعرض بيانات السكن</h3>
      <p class="text-[#8D6E63] font-bold">الرجاء إدخال رقم الرحلة أعلاه</p>
    </div>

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
