<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useDriversStore } from '@/stores/drivers'
import { useTransportsStore } from '@/stores/transports'
import { useRoutesStore } from '@/stores/routes'
import { storeToRefs } from 'pinia'
const authStore = useAuthStore()
const driversStore = useDriversStore()
const transportsStore = useTransportsStore()
const routesStore = useRoutesStore()
const { drivers } = storeToRefs(driversStore)
const { transports } = storeToRefs(transportsStore)
const { routes } = storeToRefs(routesStore)
const { isLoading: isDriversLoading } = storeToRefs(driversStore)

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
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
  Bus, MapPin, Clock, Plus, Search, Edit2, Trash2,
  Navigation, UserCheck, Car, Train, AlertTriangle,
  Activity, ShieldCheck, Box, Globe, User, Gauge, Settings,
  ArrowRightLeft, ChevronRight, LayoutGrid, Phone, CreditCard,
  CalendarDays, Truck, Users
} from 'lucide-vue-next'

// --- SHARED STATE ---
const activeTab = ref('vehicles')
const searchQuery = ref('')
const isEditing = ref(false)
const isDeleting = ref(false)
const dialogMode = ref('ADD') 
const errorMessage = ref('')

// Initial fetch handled by watcher or onMounted
onMounted(() => {
    driversStore.fetchDrivers()
    transportsStore.fetchTransports()
    routesStore.fetchRoutes()
})

// --- DATA ---
// --- COMPUTED ---
// Using transports store data
const filteredVehicles = computed(() => transports.value.filter(t => (t.route?.start_location || '').includes(searchQuery.value) || (t.route?.end_location || '').includes(searchQuery.value) || (t.route?.route_name || '').includes(searchQuery.value)))
const filteredDrivers = computed(() => drivers.value.filter(d => (d.name || '').includes(searchQuery.value)))
const filteredRoutes = computed(() => routes.value.filter(r => (r.route_name || '').includes(searchQuery.value) || (r.start_location || '').includes(searchQuery.value) || (r.end_location || '').includes(searchQuery.value)))

const getVehicleTypeLabel = (type) => ({ BUS: 'حافلة', VAN: 'عائلية', CAR: 'خاصة', TRAIN: 'قطار' }[type] || type)
const getAssignedVehiclePlate = (id) => 'غير محدد' // vehicles.value lookup removed as vehicle mock data is gone

// --- ACTIONS ---
const currentItem = ref(null)
const itemToDelete = ref(null)

const openAdd = () => {
  errorMessage.value = ''; dialogMode.value = 'ADD'
  if (activeTab.value === 'vehicles') currentItem.value = { transport_type: 'BUS', route_id: null, departure_time: '', arrival_time: '', notes: '', driver_id: null }
  else if (activeTab.value === 'routes') currentItem.value = { route_name: '', start_location: '', end_location: '', estimated_duration_mins: '', distance_km: '' }
  else if (activeTab.value === 'drivers') currentItem.value = { name: '', phone_number: '', license_number: '', status: 'ACTIVE' }
  isEditing.value = true
}

const openEdit = (item) => { errorMessage.value = ''; dialogMode.value = 'EDIT'; currentItem.value = { ...item }; isEditing.value = true }
const confirmDelete = (item) => { errorMessage.value = ''; itemToDelete.value = item; isDeleting.value = true }

const saveItem = async () => {
  errorMessage.value = ''
  try {
    if (activeTab.value === 'drivers') {
        if (dialogMode.value === 'ADD') {
            await driversStore.addDriver(currentItem.value)
        } else {
            const idToUpdate = currentItem.value.driver_id || currentItem.value.id
            await driversStore.updateDriver(idToUpdate, currentItem.value)
        }
    } else if (activeTab.value === 'vehicles') {
        if (dialogMode.value === 'ADD') {
            await transportsStore.addTransport(currentItem.value)
        } else {
            const idToUpdate = currentItem.value.transport_id || currentItem.value.id
            await transportsStore.updateTransport(idToUpdate, currentItem.value)
        }
    } else if (activeTab.value === 'routes') {
        if (dialogMode.value === 'ADD') {
            await routesStore.addRoute(currentItem.value)
        } else {
            const idToUpdate = currentItem.value.route_id || currentItem.value.id
            await routesStore.updateRoute(idToUpdate, currentItem.value)
        }
    }
    isEditing.value = false
  } catch (e) { errorMessage.value = e.message || 'حدث خطأ' }
}

const deleteItemConfirmed = async () => {
    try {
        if (activeTab.value === 'drivers') {
            await driversStore.deleteDriver(itemToDelete.value.id)
        } else if (activeTab.value === 'vehicles') {
             await transportsStore.deleteTransport(itemToDelete.value.transport_id || itemToDelete.value.id)
        } else if (activeTab.value === 'routes') {
             await routesStore.deleteRoute(itemToDelete.value.route_id || itemToDelete.value.id)
        }
        isDeleting.value = false
    } catch (e) { errorMessage.value = e.message || 'فشل الحذف' }
}


</script>

<template>
  <div class="p-6 lg:p-12 max-w-[1700px] mx-auto space-y-10 bg-[#FDFCF5]/5 min-h-screen animate-in fade-in duration-700" dir="rtl">
    
    <!-- COMPACT COMMAND CENTER HEADER -->
    <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-6 border-b border-[#E6D2B5]/30">
      <div class="space-y-3">
        <div class="flex items-center gap-2">
            <div class="h-0.5 w-6 bg-[#D4AF37] rounded-full"></div>
            <p class="text-[9px] font-black text-[#8D6E63] uppercase tracking-[0.2em] leading-none">Operational Center</p>
        </div>
        <h2 class="text-2xl font-black text-[#3E2723] leading-none tracking-tight">منصة التحكم اللوجستي</h2>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <!-- Dashboard Tickers -->
        <div class="flex items-center gap-6 px-6 py-2 bg-white/40 backdrop-blur-xl rounded-xl border border-[#E6D2B5]/20 shadow-sm">
            <div class="flex items-center gap-2">
                <p class="text-[8px] font-black text-[#8D6E63] uppercase">السجلات</p>
                <p class="text-base font-black text-[#3E2723]">{{ transports ? transports.length : 0 }}</p>
            </div>

        </div>

        <Button 
          v-if="authStore.isAdmin"
          @click="openAdd"
          class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] h-10 px-6 rounded-xl font-black shadow-lg transition-all active:scale-95"
        >
          <Plus class="h-3.5 w-3.5 ml-1.5" />
          إضافة سجل
        </Button>
      </div>
    </div>

    <!-- MAIN INTERACTIVE HUB (COMPACT NAVIGATION) -->
    <div class="space-y-8">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <!-- Tactile Compact Navigation Hub -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 w-full lg:w-auto">


                <button 
                    @click="activeTab = 'vehicles'"
                    :class="[
                        'flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-300 border font-black text-xs active:scale-95 shadow-sm group whitespace-nowrap',
                        activeTab === 'vehicles' 
                            ? 'bg-[#3E2723] text-white border-[#3E2723] translate-y-[-2px]' 
                            : 'bg-white text-[#8D6E63] border-[#E6D2B5]/30 hover:bg-[#E6D2B5]/5'
                    ]"
                >
                    <div :class="['h-6 w-6 min-w-[24px] rounded-lg flex items-center justify-center transition-colors', activeTab === 'vehicles' ? 'bg-white/10' : 'bg-[#E6D2B5]/10']">
                        <Truck :class="['h-3.5 w-3.5', activeTab === 'vehicles' ? 'text-[#D4AF37]' : 'text-[#C3A988]']" />
                    </div>
                    بيانات المركبات
                </button>

                <button 
                    @click="activeTab = 'drivers'"
                    :class="[
                        'flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-300 border font-black text-xs active:scale-95 shadow-sm group whitespace-nowrap',
                        activeTab === 'drivers' 
                            ? 'bg-[#3E2723] text-white border-[#3E2723] translate-y-[-2px]' 
                            : 'bg-white text-[#8D6E63] border-[#E6D2B5]/30 hover:bg-[#E6D2B5]/5'
                    ]"
                >
                    <div :class="['h-6 w-6 min-w-[24px] rounded-lg flex items-center justify-center transition-colors', activeTab === 'drivers' ? 'bg-white/10' : 'bg-[#E6D2B5]/10']">
                        <Users :class="['h-3.5 w-3.5', activeTab === 'drivers' ? 'text-[#D4AF37]' : 'text-[#C3A988]']" />
                    </div>
                    كادر السائقين
                </button>

                <button 
                    @click="activeTab = 'routes'"
                    :class="[
                        'flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-300 border font-black text-xs active:scale-95 shadow-sm group whitespace-nowrap',
                        activeTab === 'routes' 
                            ? 'bg-[#3E2723] text-white border-[#3E2723] translate-y-[-2px]' 
                            : 'bg-white text-[#8D6E63] border-[#E6D2B5]/30 hover:bg-[#E6D2B5]/5'
                    ]"
                >
                    <div :class="['h-6 w-6 min-w-[24px] rounded-lg flex items-center justify-center transition-colors', activeTab === 'routes' ? 'bg-white/10' : 'bg-[#E6D2B5]/10']">
                        <MapPin :class="['h-3.5 w-3.5', activeTab === 'routes' ? 'text-[#D4AF37]' : 'text-[#C3A988]']" />
                    </div>
                    المسارات
                </button>
            </div>

            <!-- Compact Search -->
            <div class="relative w-full lg:w-72 group">
                <Search class="absolute right-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#C3A988] transition-colors group-focus-within:text-[#3E2723]" />
                <Input v-model="searchQuery" placeholder="بحث مخصص..." class="h-10 pr-10 rounded-xl border border-[#E6D2B5]/40 bg-white shadow-sm focus:ring-1 focus:ring-[#D4AF37]/20 text-[11px] font-bold transition-all" />
            </div>
        </div>

        <Tabs v-model="activeTab" class="w-full">
            <!-- CONTENT AREA -->
            <!-- CONTENT AREA -->


            <TabsContent value="vehicles" class="animate-in scale-in-95 duration-500">
                <div v-if="filteredVehicles.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card v-for="t in filteredVehicles" :key="t.id" class="group bg-white/60 backdrop-blur-xl border border-[#E6D2B5]/30 rounded-2xl p-6 hover:translate-y-[-5px] transition-all duration-500 shadow-sm hover:shadow-lg overflow-hidden relative">
                        <div class="flex items-start justify-between mb-4">
                            <div class="h-9 w-9 rounded-xl bg-[#3E2723] flex items-center justify-center shadow-md group-hover:rotate-6 transition-all">
                                <component :is="t.transport_type === 'BUS' ? Bus : Car" class="h-3.5 w-3.5 text-[#D4AF37]" />
                            </div>
                            <Badge variant="outline" class="font-black px-3 h-6 rounded-lg border text-[8px] bg-white text-[#3E2723] border-[#E6D2B5]">
                                {{ getVehicleTypeLabel(t.transport_type) }}
                            </Badge>
                        </div>
                        <div class="space-y-4">
                            <div class="space-y-1">
                                <p class="text-[8px] font-black text-[#8D6E63] uppercase tracking-[0.2em]">المسار</p>
                                <h3 class="text-sm font-black text-[#3E2723] leading-tight">{{ t.route?.route_name || 'غير محدد' }}</h3>
                                <div v-if="t.route" class="flex items-center gap-1.5 mt-1 text-[9px] font-bold text-[#8D6E63]"><Navigation class="h-3 w-3 text-[#D4AF37]" /> {{ t.route.start_location }} <ArrowRightLeft class="inline-block h-3 w-3 mx-1 text-[#C3A988]" /> {{ t.route.end_location }}</div>
                            </div>
                            <div class="flex items-center gap-4 border-t border-[#E6D2B5]/10 pt-3">
                                <div class="flex items-center gap-1.5 text-[9px] font-black text-[#8D6E63]"><Clock class="h-3 w-3 text-[#D4AF37]" /> {{ t.departure_time }}</div>
                                <div class="flex items-center gap-1.5 text-[9px] font-black text-[#8D6E63]" v-if="t.driver"><User class="h-3 w-3 text-[#D4AF37]" /> {{ t.driver.name }}</div>
                            </div>
                        </div>
                        <!-- Compact Admin Actions -->
                        <div v-if="authStore.isAdmin" class="mt-6 pt-4 border-t border-[#E6D2B5]/10 flex gap-2">
                            <Button @click="openEdit(t)" variant="outline" class="flex-1 rounded-xl h-9 border-[#E6D2B5]/60 text-[#3E2723] font-black text-[10px] bg-white hover:bg-[#FDFCF5]">تعديل</Button>
                            <Button @click="confirmDelete(t)" variant="ghost" class="h-9 w-9 rounded-xl text-red-200 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 flex items-center justify-center p-0">
                                <Trash2 class="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    </Card>
                </div>
                <div v-else class="text-center py-20 bg-white/40 rounded-3xl border border-dashed border-[#E6D2B5]">
                    <div class="h-16 w-16 mx-auto bg-[#E6D2B5]/20 rounded-2xl flex items-center justify-center mb-4">
                        <Truck class="h-8 w-8 text-[#D4AF37]" />
                    </div>
                    <h3 class="text-lg font-black text-[#3E2723]">لا توجد مركبات مسجلة</h3>
                    <p class="text-xs text-[#8D6E63] mt-2 mb-6">لم يتم إضافة أي مركبات للنقل حتى الآن.</p>
                    <Button @click="openAdd" class="bg-[#3E2723] text-[#E6D2B5] h-9 px-6 rounded-xl text-xs font-bold">إضافة مركبة جديدة</Button>
                </div>
            </TabsContent>

            <TabsContent value="drivers" class="animate-in slide-in-from-left-3 duration-500">
                <div v-if="filteredDrivers.length > 0" class="space-y-4">
                    <div v-for="d in filteredDrivers" :key="d.id" class="bg-white border border-[#E6D2B5]/20 rounded-2xl p-5 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-[#FDFCF5]/40 hover:shadow-md transition-all duration-500 group">
                        <div class="flex items-center gap-6">
                            <div class="h-12 w-12 rounded-full border-2 border-white shadow-lg bg-gradient-to-br from-[#E6D2B5] to-[#D4AF37] p-0.5 group-hover:scale-105 transition-all">
                                <div class="h-full w-full rounded-full bg-white flex items-center justify-center text-[#3E2723]">
                                    <User class="h-4.5 w-4.5" />
                                </div>
                            </div>
                            <div>
                                <div class="flex items-center gap-2">
                                    <h4 class="text-lg font-black text-[#3E2723]">{{ d.name }}</h4>
                                    <Badge :variant="d.status === 'ACTIVE' ? 'default' : 'secondary'" class="text-[8px] h-5 px-2">
                                        {{ d.status === 'ACTIVE' ? 'نشط' : 'غير نشط' }}
                                    </Badge>
                                </div>
                                <div class="flex items-center gap-4 mt-1">
                                <span class="text-[10px] font-bold text-[#8D6E63] flex items-center gap-1.5" dir="ltr"><Phone class="h-3 w-3 text-[#D4AF37]" /> {{ d.phone_number }}</span>
                                <span class="text-[10px] font-bold text-[#8D6E63] flex items-center gap-1.5"><CreditCard class="h-3 w-3 text-[#D4AF37]" /> {{ d.license_number }}</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-8">
                            <!-- Compact Admin Actions -->
                            <div v-if="authStore.isAdmin" class="flex gap-1.5">
                                <Button variant="ghost" size="icon" @click="openEdit(d)" class="h-9 w-9 text-[#C3A988] hover:text-[#3E2723] hover:bg-[#3E2723]/5 rounded-xl"><Edit2 class="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" @click="confirmDelete(d)" class="h-9 w-9 text-red-200 hover:text-red-600 hover:bg-red-50 rounded-xl"><Trash2 class="h-3.5 w-3.5" /></Button>
                            </div>
                        </div>
                    </div>
                </div>
                 <div v-else class="text-center py-20 bg-white/40 rounded-3xl border border-dashed border-[#E6D2B5]">
                    <div class="h-16 w-16 mx-auto bg-[#E6D2B5]/20 rounded-2xl flex items-center justify-center mb-4">
                        <Users class="h-8 w-8 text-[#D4AF37]" />
                    </div>
                    <h3 class="text-lg font-black text-[#3E2723]">لا يوجد سائقين</h3>
                    <p class="text-xs text-[#8D6E63] mt-2 mb-6">قائمة السائقين فارغة حالياً.</p>
                    <Button @click="openAdd" class="bg-[#3E2723] text-[#E6D2B5] h-9 px-6 rounded-xl text-xs font-bold">إضافة سائق جديد</Button>
                </div>
            </TabsContent>

            <TabsContent value="routes" class="animate-in slide-in-from-left-3 duration-500">
                <div v-if="filteredRoutes.length > 0" class="space-y-4">
                    <div v-for="r in filteredRoutes" :key="r.id" class="bg-white border border-[#E6D2B5]/20 rounded-2xl p-5 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-[#FDFCF5]/40 hover:shadow-md transition-all duration-500 group">
                        <div class="flex items-center gap-6">
                            <div class="h-12 w-12 rounded-full border-2 border-white shadow-lg bg-gradient-to-br from-[#E6D2B5] to-[#D4AF37] p-0.5 group-hover:scale-105 transition-all">
                                <div class="h-full w-full rounded-full bg-white flex items-center justify-center text-[#3E2723]">
                                    <MapPin class="h-4.5 w-4.5" />
                                </div>
                            </div>
                            <div>
                                <h4 class="text-lg font-black text-[#3E2723]">{{ r.route_name }}</h4>
                                <div class="flex items-center gap-4 mt-1">
                                <span class="text-[10px] font-bold text-[#8D6E63] flex items-center gap-1.5"><Navigation class="h-3 w-3 text-[#D4AF37]" /> {{ r.start_location }} - {{ r.end_location }}</span>
                                <span class="text-[10px] font-bold text-[#8D6E63] flex items-center gap-1.5" v-if="r.estimated_duration_mins"><Clock class="h-3 w-3 text-[#D4AF37]" /> {{ r.estimated_duration_mins }} دقيقة</span>
                                <span class="text-[10px] font-bold text-[#8D6E63] flex items-center gap-1.5" v-if="r.distance_km"><Navigation class="h-3 w-3 text-[#D4AF37]" /> {{ r.distance_km }} كم</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-8">
                            <!-- Compact Admin Actions -->
                            <div v-if="authStore.isAdmin" class="flex gap-1.5">
                                <Button variant="ghost" size="icon" @click="openEdit(r)" class="h-9 w-9 text-[#C3A988] hover:text-[#3E2723] hover:bg-[#3E2723]/5 rounded-xl"><Edit2 class="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" @click="confirmDelete(r)" class="h-9 w-9 text-red-200 hover:text-red-600 hover:bg-red-50 rounded-xl"><Trash2 class="h-3.5 w-3.5" /></Button>
                            </div>
                        </div>
                    </div>
                </div>
                 <div v-else class="text-center py-20 bg-white/40 rounded-3xl border border-dashed border-[#E6D2B5]">
                    <div class="h-16 w-16 mx-auto bg-[#E6D2B5]/20 rounded-2xl flex items-center justify-center mb-4">
                        <MapPin class="h-8 w-8 text-[#D4AF37]" />
                    </div>
                    <h3 class="text-lg font-black text-[#3E2723]">لا توجد مسارات</h3>
                    <p class="text-xs text-[#8D6E63] mt-2 mb-6">لم يتم إضافة أي مسارات للنقل حتى الآن.</p>
                    <Button @click="openAdd" class="bg-[#3E2723] text-[#E6D2B5] h-9 px-6 rounded-xl text-xs font-bold">إضافة مسار جديد</Button>
                </div>
            </TabsContent>
        </Tabs>
    </div>

    <!-- COMPACT OPERATIONAL DIALOG -->
    <Dialog v-model:open="isEditing">
      <DialogContent class="max-w-xl bg-[#FDFCF5] border-none rounded-3xl p-0 shadow-2xl text-right overflow-hidden">
        <div class="bg-[#3E2723] px-10 py-10 flex items-center justify-between">
            <div class="space-y-1.5">
                <DialogTitle class="text-2xl font-black text-[#E6D2B5]">{{ dialogMode === 'ADD' ? 'تسجيل جديد' : 'تحديث البيانات' }}</DialogTitle>
                <DialogDescription class="text-[8px] font-bold text-[#D4AF37] uppercase tracking-wider opacity-80">Logistics Protocol - {{ dialogMode === 'ADD' ? 'إضافة سجل جديد' : 'تعديل البيانات' }}</DialogDescription>
            </div>
            <div class="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center">
                <Settings class="h-5 w-5 text-[#D4AF37]" />
            </div>
        </div>

        <div v-if="currentItem" class="p-10 space-y-8">
            <div v-if="errorMessage" class="bg-red-50 p-4 rounded-xl flex items-center gap-3 text-red-800 font-black shadow-sm text-[10px]">
                <AlertTriangle class="h-4 w-4" /> {{ errorMessage }}
            </div>



            <div v-if="activeTab === 'vehicles'" class="space-y-6">
                <div class="space-y-1.5">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase">نوع النقل</Label>
                    <select v-model="currentItem.transport_type" class="w-full h-11 bg-white border border-[#E6D2B5]/50 rounded-xl px-5 font-black outline-none focus:border-[#D4AF37] text-[11px]">
                        <option value="BUS">حافلة (Bus)</option>
                        <option value="VAN">فان (Van)</option>
                        <option value="CAR">سيارة (Car)</option>
                        <option value="TRAIN">قطار (Train)</option>
                    </select>
                </div>
                <div class="space-y-1.5">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase">المسار</Label>
                    <select v-model="currentItem.route_id" class="w-full h-11 bg-white border border-[#E6D2B5]/50 rounded-xl px-5 font-black outline-none focus:border-[#D4AF37] text-[11px]">
                         <option :value="null">-- اختر المسار --</option>
                         <option v-for="r in routes" :key="r.id" :value="r.route_id || r.id">
                            {{ r.route_name }} ({{ r.start_location }} - {{ r.end_location }})
                         </option>
                    </select>
                </div>
                <div class="grid grid-cols-2 gap-6">
                    <div class="space-y-1.5">
                        <Label class="font-black text-[10px] text-[#8D6E63] uppercase">وقت المغادرة</Label>
                        <Input v-model="currentItem.departure_time" type="time" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" />
                    </div>
                    <div class="space-y-1.5">
                        <Label class="font-black text-[10px] text-[#8D6E63] uppercase">وقت الوصول</Label>
                        <Input v-model="currentItem.arrival_time" type="time" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" />
                    </div>
                </div>
                 <div class="space-y-1.5">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase">تخصيص السائق</Label>
                    <select v-model="currentItem.driver_id" class="w-full h-11 bg-white border border-[#E6D2B5]/50 rounded-xl px-4 font-black outline-none text-[11px]">
                        <option :value="null">-- اختر سائق (اختياري) --</option>
                        <option v-for="driver in drivers" :key="driver.id" :value="driver.driver_id">
                            {{ driver.name }} ({{ driver.status === 'ACTIVE' ? 'نشط' : 'غير نشط' }})
                        </option>
                    </select>
                </div>
                 <div class="space-y-1.5">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase">ملاحظات</Label>
                    <Input v-model="currentItem.notes" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" />
                </div>
            </div>

            <div v-if="activeTab === 'drivers'" class="space-y-6">
                <div class="space-y-1.5">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase">الاسم الكامل</Label>
                    <Input v-model="currentItem.name" class="h-11 rounded-xl border-[#E6D2B5]/50 font-black px-6" />
                </div>
                <div class="grid grid-cols-2 gap-6 px-1">
                    <div class="space-y-1.5"><Label class="font-black text-[10px] text-[#8D6E63] uppercase">الجوال</Label><Input v-model="currentItem.phone_number" class="h-11 rounded-xl border-[#E6D2B5]/50 font-black text-center text-xs" dir="ltr" /></div>
                    <div class="space-y-1.5"><Label class="font-black text-[10px] text-[#8D6E63] uppercase">الرخصة</Label><Input v-model="currentItem.license_number" class="h-11 rounded-xl border-[#E6D2B5]/50 font-black text-center text-xs" /></div>
                </div>
                <div class="space-y-1.5">
                    <div class="space-y-1.5">
                        <Label class="font-black text-[10px] text-[#8D6E63] uppercase">الحالة</Label>
                        <select v-model="currentItem.status" class="w-full h-11 bg-white border border-[#E6D2B5]/50 rounded-xl px-4 font-black outline-none text-[11px]">
                            <option value="ACTIVE">نشط (Active)</option>
                            <option value="INACTIVE">غير نشط (Inactive)</option>
                        </select>
                </div>
            </div>
          </div>

            <div v-if="activeTab === 'routes'" class="space-y-6">
                <div class="space-y-1.5">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase">اسم المسار</Label>
                    <Input v-model="currentItem.route_name" class="h-11 rounded-xl border-[#E6D2B5]/50 font-black px-6" />
                </div>
                <div class="grid grid-cols-2 gap-6">
                    <div class="space-y-1.5"><Label class="font-black text-[10px] text-[#8D6E63] uppercase">من</Label><Input v-model="currentItem.start_location" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" /></div>
                    <div class="space-y-1.5"><Label class="font-black text-[10px] text-[#8D6E63] uppercase">إلى</Label><Input v-model="currentItem.end_location" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" /></div>
                </div>
                <div class="grid grid-cols-2 gap-6">
                    <div class="space-y-1.5">
                        <Label class="font-black text-[10px] text-[#8D6E63] uppercase">المسافة (كم)</Label>
                        <Input v-model="currentItem.distance_km" type="number" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" />
                    </div>
                    <div class="space-y-1.5">
                        <Label class="font-black text-[10px] text-[#8D6E63] uppercase">الوقت المقدر (دقيقة)</Label>
                        <Input v-model="currentItem.estimated_duration_mins" type="number" class="h-11 rounded-xl border-[#E6D2B5]/50 px-5 font-black" />
                    </div>
                </div>
            </div>
        </div>

        <DialogFooter class="p-10 border-t border-[#E6D2B5]/10 bg-white/20 flex flex-row-reverse gap-4">
            <Button @click="saveItem" class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-xl h-12 font-black">حفظ البيانات</Button>
            <Button variant="outline" @click="isEditing = false" class="flex-1 rounded-xl h-12 font-black border-[#E6D2B5]/60 text-[#8D6E63]">إلغاء</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- COMPACT DELETE ALERT -->
    <AlertDialog v-model:open="isDeleting">
      <AlertDialogContent class="bg-[#FDFCF5] rounded-3xl p-12 text-right border-none shadow-2xl">
        <AlertDialogHeader class="space-y-6 text-center">
          <div class="mx-auto h-14 w-14 rounded-full bg-red-50 flex items-center justify-center border-2 border-white shadow-lg">
             <Trash2 class="h-6 w-6 text-red-500" />
          </div>
          <AlertDialogTitle class="text-2xl font-black text-[#3E2723]">تأكيد الحذف</AlertDialogTitle>
          <AlertDialogDescription class="font-bold text-[#8D6E63] text-sm leading-relaxed max-w-sm mx-auto">
             هل ترغب في مسح هذا السجل؟ لن تتأثر بيانات الرحلات السابقة.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div v-if="errorMessage" class="bg-red-50 p-4 rounded-xl text-red-900 text-xs font-black my-6 text-center italic">{{ errorMessage }}</div>
        <div class="flex gap-4 mt-8 justify-center">
            <AlertDialogAction @click="deleteItemConfirmed" class="bg-red-600 hover:bg-red-700 text-white rounded-xl h-12 px-10 font-black shadow-lg">حذف</AlertDialogAction>
            <AlertDialogCancel class="rounded-xl h-12 px-10 font-black border-[#E6D2B5]/60 text-[#8D6E63]">تراجع</AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>

  </div>
</template>

<style scoped>
.animate-in {
  animation-duration: 0.5s;
  animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
}
::-webkit-scrollbar {
  width: 3px;
}
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #E6D2B5/60; border-radius: 10px; }
</style>
