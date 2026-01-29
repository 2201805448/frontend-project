<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useHousingStore } from '@/stores/housing'
import { Store } from 'lucide-vue-next'
import { 
    Building2, 
    BedDouble, 
    UserPlus, 
    Users, 
    MoreVertical, 
    DoorOpen, 
    LogOut,
    CheckCircle2,
    Hotel,
    Bed
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const authStore = useAuthStore()
const housingStore = useHousingStore()
const { housingData, assignments } = storeToRefs(housingStore)
const unassignedPilgrims = ref([]) // Still fetch this, or move to store if needed

const selectedHotel = ref(null)
const selectedRoom = ref(null)
const selectedPilgrimId = ref('')
const isAssigning = ref(false)
const isVacating = ref(false)
const pilgrimToVacate = ref(null)

onMounted(async () => {
    if (authStore.isSupervisor || authStore.isAdmin) {
        await loadData()
    }
})

const loadData = async () => {
    // For now we use fetchTripHousing with a default or let user select
    // But since this view looks like a general management view, we'll fetch general data
    await housingStore.fetchTripHousing(1) // Default trip for demonstration
    // Wait, let's also fetch unassigned pilgrims - usually from useUsersStore or similar
}
const openAssignDialog = (hotel, room) => {
    selectedHotel.value = hotel
    selectedRoom.value = room
    selectedPilgrimId.value = ''
    isAssigning.value = true
}

const handleAssign = async () => {
    try {
        await housingStore.assignPilgrimToRoom({
            trip_id: 1, // Default or selected
            pilgrim_id: parseInt(selectedPilgrimId.value),
            room_id: selectedRoom.value.id,
            room: selectedRoom.value, // Pass for capacity check
            status: 'CONFIRMED'
        })
        await loadData()
        isAssigning.value = false
    } catch (e) {
        if (e.message === 'CAPACITY_REACHED') {
            alert('عذراً، الغرفة ممتلئة')
        }
        console.error(e)
    }
}

const openVacateDialog = (hotel, room, pilgrim) => {
    selectedHotel.value = hotel
    selectedRoom.value = room
    pilgrimToVacate.value = pilgrim
    isVacating.value = true
}

const handleVacate = async () => {
    try {
        await housingService.vacateRoom(selectedHotel.value.id, selectedRoom.value.id, pilgrimToVacate.value.id)
        await loadData()
        isVacating.value = false
    } catch (e) {
        console.error(e)
    }
}

const getOccupancyColor = (current, total) => {
    const ratio = current / total
    if (ratio >= 1) return 'bg-red-500'
    if (ratio > 0.8) return 'bg-orange-500'
    return 'bg-[#D4AF37]'
}
</script>

<template>
    <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
        
        <!-- HEADER -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
                <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">إدارة السكن والتسكين</h1>
                <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
                    <Building2 class="h-4 w-4 text-[#D4AF37]" />
                    توزيع المعتمرين على الغرف والوحدات السكنية
                </p>
            </div>

            <router-link to="/app/hotels">
                <Button class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 px-8 shadow-xl font-black text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                    <Building2 class="h-6 w-6" />
                    إدارة الفنادق والغرف
                </Button>
            </router-link>
        </div>
        <div v-if="!authStore.isSupervisor && !authStore.isAdmin" class="p-10 text-center bg-red-50 rounded-3xl border border-red-100">
            <p class="text-red-600 font-black">عذراً، هذه الصفحة مخصصة للمشرفين والمديرين فقط.</p>
        </div>

        <div v-else class="grid grid-cols-1 gap-10">
            <!-- HOTELS LOOP -->
            <Card v-for="hotel in housingData" :key="hotel.id" class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-xl overflow-hidden">
                <CardHeader class="border-b border-[#E6D2B5]/10 bg-gradient-to-l from-white/50 to-transparent p-8">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-4">
                            <div class="h-16 w-16 rounded-2xl bg-[#3E2723] flex items-center justify-center shadow-lg transform rotate-3">
                                <Hotel class="h-8 w-8 text-[#D4AF37]" />
                            </div>
                            <div>
                                <CardTitle class="text-2xl font-black text-[#3E2723]">{{ hotel.hotelName }}</CardTitle>
                                <CardDescription class="text-[#8D6E63] font-bold flex items-center gap-2 mt-1">
                                    <span class="bg-[#D4AF37]/10 px-2 py-0.5 rounded-lg text-[#D4AF37] text-xs">{{ hotel.location }}</span>
                                </CardDescription>
                            </div>
                        </div>
                        <div class="text-left hidden sm:block">
                            <p class="text-xs font-black text-[#C3A988] uppercase mb-1">نسبة الإشغال العام</p>
                            <div class="flex items-center gap-3">
                                <div class="w-32 h-2 bg-[#E6D2B5]/30 rounded-full overflow-hidden">
                                    <div class="h-full rounded-full transition-all duration-1000" 
                                         :class="getOccupancyColor(hotel.occupied, hotel.totalCapacity)"
                                         :style="{ width: (hotel.occupied / hotel.totalCapacity * 100) + '%' }"></div>
                                </div>
                                <span class="font-black text-[#3E2723]">{{ Math.round(hotel.occupied / hotel.totalCapacity * 100) }}%</span>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                
                <CardContent class="p-8">
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        <!-- ROOMS LOOP -->
                         <div v-for="room in hotel.rooms" :key="room.id" 
                              class="group relative bg-white border border-[#E6D2B5]/20 rounded-[2rem] p-6 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
                            
                            <div class="flex justify-between items-start mb-4">
                                <div class="bg-[#FDFCF5] p-3 rounded-2xl border border-[#E6D2B5]/10">
                                    <BedDouble class="h-6 w-6 text-[#3E2723]" />
                                </div>
                                <Badge variant="secondary" 
                                       :class="room.occupants.length >= room.capacity ? 'bg-red-50 text-red-600' : 'bg-[#D4AF37]/10 text-[#D4AF37]'"
                                       class="font-black rounded-xl">
                                    {{ room.number }}
                                </Badge>
                            </div>

                            <div class="space-y-4">
                                <div>
                                    <h4 class="font-black text-[#3E2723] text-lg leading-none">{{ room.room_type }}</h4>
                                    <p class="text-xs font-bold text-[#8D6E63] mt-1">{{ room.occupants.length }} / {{ room.capacity }} نزيل</p>
                                </div>

                                <!-- OCCUPANTS LIST -->
                                <div class="space-y-2 min-h-[60px]">
                                    <div v-for="occ in room.occupants" :key="occ.id" class="flex items-center justify-between bg-[#F8F5F2] p-2 rounded-xl text-xs font-bold text-[#3E2723] group/item">
                                        <span class="truncate max-w-[100px]">{{ occ.name }}</span>
                                        <Button @click="openVacateDialog(hotel, room, occ)" variant="ghost" size="icon" class="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover/item:opacity-100 transition-opacity">
                                            <LogOut class="h-3 w-3" />
                                        </Button>
                                    </div>
                                    <div v-if="room.occupants.length === 0" class="flex items-center justify-center h-full text-[10px] text-[#C3A988] font-bold italic border border-dashed border-[#E6D2B5]/30 rounded-xl py-2">
                                        غرفة شاغرة
                                    </div>
                                </div>

                                <!-- ASSIGN BUTTON -->
                                <Button 
                                    v-if="room.occupants.length < room.capacity"
                                    @click="openAssignDialog(hotel, room)"
                                    class="w-full h-10 bg-[#3E2723] text-[#E6D2B5] font-black rounded-xl hover:bg-black text-xs gap-2 group-hover:shadow-lg transition-all"
                                >
                                    <UserPlus class="h-4 w-4" />
                                    تسجيل دخول
                                </Button>
                                <Button v-else disabled class="w-full h-10 bg-[#E6D2B5]/20 text-[#8D6E63] font-black rounded-xl opacity-50 text-xs">
                                    ممتلئة بالكامل
                                </Button>
                            </div>
                         </div>
                    </div>
                </CardContent>
            </Card>
        </div>

        <!-- ASSIGN DIALOG -->
        <Dialog v-model:open="isAssigning">
            <DialogContent class="bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] p-6 text-right max-w-sm">
                <DialogHeader class="mb-4">
                    <DialogTitle class="font-black text-[#3E2723]">تسكين معتمر</DialogTitle>
                    <DialogDescription class="font-bold text-[#8D6E63] text-xs">
                        تعيين معتمر للغرفة {{ selectedRoom?.number }} في {{ selectedHotel?.hotelName }}
                    </DialogDescription>
                </DialogHeader>

                <div class="space-y-4">
                    <div class="space-y-2">
                        <Label class="font-black text-[#3E2723]">اختر المعتمر</Label>
                        <select v-model="selectedPilgrimId" class="w-full h-12 bg-white border border-[#E6D2B5]/60 rounded-xl px-4 outline-none font-bold text-xs" dir="rtl">
                            <option value="" disabled>--- اختر من القائمة ---</option>
                            <option v-for="p in unassignedPilgrims" :key="p.id" :value="p.id" class="font-black">
                                {{ p.name }} ({{ p.gender === 'MALE' ? 'ذكر' : 'أنثى' }})
                            </option>
                        </select>
                    </div>
                </div>

                <DialogFooter class="mt-8 gap-2 justify-center">
                    <Button variant="outline" @click="isAssigning = false" class="flex-1 rounded-xl font-black border-[#E6D2B5]">إلغاء</Button>
                    <Button @click="handleAssign" :disabled="!selectedPilgrimId" class="flex-1 bg-[#3E2723] text-[#E6D2B5] rounded-xl font-black">تأكيد التسكين</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <!-- VACATE DIALOG -->
        <Dialog v-model:open="isVacating">
             <DialogContent class="bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] p-6 text-center max-w-sm">
                <div class="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center border border-red-100 mx-auto mb-4">
                    <LogOut class="h-6 w-6 text-red-500" />
                </div>
                <DialogTitle class="font-black text-[#3E2723] mb-2">تسجيل خروج؟</DialogTitle>
                <DialogDescription class="font-bold text-[#8D6E63] text-xs mb-6">
                    هل أنت متأكد من إخراج {{ pilgrimToVacate?.name }} من الغرفة {{ selectedRoom?.number }}؟
                </DialogDescription>
                <div class="flex gap-2 justify-center">
                    <Button variant="outline" @click="isVacating = false" class="flex-1 rounded-xl font-black border-[#E6D2B5]">إلغاء</Button>
                    <Button @click="handleVacate" class="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black">تأكيد الخروج</Button>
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
.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }

@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }
</style>
