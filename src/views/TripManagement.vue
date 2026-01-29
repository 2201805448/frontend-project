<script setup>
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useHotelsStore } from '@/stores/hotels'
import { useTripsStore } from '@/stores/trips'
import { useTransportsStore } from '@/stores/transports'
import { useRoutesStore } from '@/stores/routes'
import { useActivitiesStore } from '@/stores/activities'
import { storeToRefs } from 'pinia'
import { onMounted } from 'vue'

const authStore = useAuthStore()
const hotelsStore = useHotelsStore()
const tripsStore = useTripsStore()
const transportsStore = useTransportsStore()
const routesStore = useRoutesStore()
const activitiesStore = useActivitiesStore()

const { transports } = storeToRefs(transportsStore)
const { routes } = storeToRefs(routesStore)
const { activities } = storeToRefs(activitiesStore)

const { trips, isLoading: tripsLoading } = storeToRefs(tripsStore)
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Plane, 
  Hotel, 
  MapPin, 
  Calendar, 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2,
  ExternalLink,
  Bed,
  ArrowRightLeft,
  Info,
  Link as LinkIcon,
  Package as PackageIcon,
  Flag,
  Clock,
  XCircle,
  CheckCircle,
  Truck,
  Activity,
  Users,
  MessageCircle,
  Send,
  User,
  X
} from 'lucide-vue-next'
import { tripChatService } from '@/services/tripChatService'
import { exportService } from '@/services/exportService'
import { FileText, Download, TrendingUp } from 'lucide-vue-next'

// Stores now handle data fetching and persistence




const searchQuery = ref('')
const filteredTrips = computed(() => {
  return trips.value.filter(t => 
    t.flight_number.toLowerCase().includes(searchQuery.value.toLowerCase()) || 
    t.airline.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    (t.trip_name && t.trip_name.toLowerCase().includes(searchQuery.value.toLowerCase()))
  )
})

const isTripEditing = ref(false)
const isTripCancelling = ref(false)

const isLinkingDialog = ref(false)
const isTransportDialogOpen = ref(false)
const tripDialogMode = ref('ADD') 
const currentTrip = ref(null)
const tripToCancel = ref(null)
const tripToLink = ref(null)
const tripToExport = ref(null)
const isTripExportOpen = ref(false)
const isExportingPDF = ref(false)
const isExportingExcel = ref(false)
const isActivityPickerOpen = ref(false)
const activitySearchQuery = ref('')



// Linking state
const linkForm = ref({
  accommodation_id: '',
  selectedRooms: [],
  check_in: '',
  check_out: ''
})

const transportForm = ref({
    transport_id: '',
    route_id: '',
    departure_time: '',
    arrival_time: ''
})

const openAddTrip = () => {
  tripDialogMode.value = 'ADD'
  currentTrip.value = {
    trip_name: '',
    flight_number: '',
    airline: '',
    route: '',
    start_date: '',
    end_date: '',
    status: 'PLANNED',
    linked_accommodations: [],
    capacity: 50,
    stages: []
  }
  isTripEditing.value = true
}

const openEditTrip = (trip) => {
  tripDialogMode.value = 'EDIT'
  currentTrip.value = JSON.parse(JSON.stringify(trip))
  isTripEditing.value = true
}

const confirmCancelTrip = (trip) => {
  tripToCancel.value = trip
  isTripCancelling.value = true
}

const saveTrip = async () => {
  try {
    // 1. Validation: end_date >= start_date
    if (currentTrip.value.start_date && currentTrip.value.end_date) {
        if (new Date(currentTrip.value.end_date) < new Date(currentTrip.value.start_date)) {
            toast.addToast('فشل التحقق: تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء', 'error')
            return
        }
    }

    if (tripDialogMode.value === 'ADD') {
        await tripsStore.addTrip(currentTrip.value)
        toast.addToast('تم إنشاء الرحلة بنجاح', 'success')
    } else {
        await tripsStore.updateTrip(currentTrip.value.id, currentTrip.value)
        
        // Handle Activities with HH:mm format
        for (const stage of currentTrip.value.stages) {
            if (stage.activity_id && (String(stage.activity_id).length > 10)) { 
                 await tripsStore.addActivity({ ...stage, trip_id: currentTrip.value.id })
            } else {
                 await tripsStore.updateActivity(stage.activity_id, stage)
            }
        }
        toast.addToast('تم تحديث بيانات الرحلة بنجاح', 'success')
    }
    await tripsStore.fetchTrips()
    isTripEditing.value = false
  } catch (err) {
    console.error('Save trip failed:', err)
    const msg = tripsStore.error || 'حدث خطأ أثناء حفظ الرحلة'
    toast.addToast(msg, 'error')
  }
}

const cancelTrip = async () => {
  try {
    await tripsStore.cancelTrip(tripToCancel.value.id)
    isTripCancelling.value = false
  } catch (err) {
    console.error('Cancel trip failed:', err)
  }
}

const openLinkingDialog = (trip) => {
  tripToLink.value = trip
  linkForm.value = {
    accommodation_id: '',
    selectedRooms: [],
    check_in: '',
    check_out: ''
  }
  isLinkingDialog.value = true
}

onMounted(async () => {
    await Promise.all([
        hotelsStore.fetchHotels(),
        tripsStore.fetchTrips(),
        transportsStore.fetchTransports(),
        routesStore.fetchRoutes(),
        activitiesStore.fetchActivities()
    ])
})


const selectedHotelRef = computed(() => {
  return hotelsStore.hotels.find(h => String(h.id) === String(linkForm.value.accommodation_id))
})

const saveLink = async () => {
  try {
    const payload = {
        accommodation_id: linkForm.value.accommodation_id,
        trip_id: tripToLink.value.id,
        check_in: linkForm.value.check_in,
        check_out: linkForm.value.check_out,
        rooms: linkForm.value.selectedRooms
    }

    // Call HotelsStore linkHotelToTrip which hits the correct pivot endpoint
    await hotelsStore.linkHotelToTrip(payload)
    
    // Refresh trips to show linked status
    await tripsStore.fetchTrips()
    
    isLinkingDialog.value = false
  } catch (err) {
    console.error('Linking hotel failed:', err)
  }
}

const addStage = () => {
  currentTrip.value.stages.push({
    activity_id: Date.now(),
    trip_id: currentTrip.value.id,
    activity_type: '',
    activity_date: currentTrip.value.start_date,
    activity_time: '',
    end_time: '',
    location: '',
    status: 'scheduled',
    description: '',
    icon: Activity
  })
}

const openActivityPicker = () => {
    activitySearchQuery.value = '';
    isActivityPickerOpen.value = true;
}

const selectFromRegistry = (activity) => {
    currentTrip.value.stages.push({
        activity_id: Date.now(), // Generate temporary ID for unsaved items
        trip_id: currentTrip.value.id,
        activity_type: activity.title,
        activity_date: currentTrip.value.start_date,
        activity_time: activity.start_time || '', // Fallback if available
        end_time: activity.end_time || '',
        location: activity.location,
        status: 'scheduled',
        description: activity.description,
        icon: Activity
    });
    isActivityPickerOpen.value = false;
    toast.addToast(`تمت إضافة "${activity.title}" بنجاح`, 'success');
}

const filteredRegistryActivities = computed(() => {
    const q = activitySearchQuery.value.toLowerCase();
    return activities.value.filter(a => 
        a.title.toLowerCase().includes(q) || 
        a.location.toLowerCase().includes(q)
    );
})

const removeStage = async (index) => {
  const stage = currentTrip.value.stages[index]
  
  // If it's a persisted activity (not a temp ID), delete from backend
  if (stage.activity_id && String(stage.activity_id).length < 10) {
      if(confirm('هل أنت متأكد من حذف هذا النشاط؟')) {
          await tripsStore.deleteActivity(stage.activity_id)
          currentTrip.value.stages.splice(index, 1)
      }
  } else {
      // Just remove from UI array if it was unsaved
      currentTrip.value.stages.splice(index, 1)
  }
}

const openTransportDialog = () => {
    transportForm.value = {
        transport_id: '',
        route_id: '',
        departure_time: '',
        arrival_time: ''
    }
    isTransportDialogOpen.value = true
}

const saveTransportToTrip = async () => {
    try {
        if (!currentTrip.value?.id) return;

        const selectedTransport = transports.value.find(t => String(t.id) === String(transportForm.value.transport_id));
        const selectedRoute = routesStore.routes.find(r => String(r.id) === String(transportForm.value.route_id));

        if (!selectedTransport || !selectedRoute) {
            toast.addToast('يرجى اختيار المركبة والمسار بشكل صحيح', 'error');
            return;
        }

        // Standardize Time Format to HH:mm
        const formatTime = (dt) => {
             if (!dt) return null;
             // Handle both datetime-local and direct time strings
             return dt.includes('T') ? dt.split('T')[1].substring(0, 5) : dt.substring(0, 5);
        };

        const payload = {
            trip_id: Number(currentTrip.value.id),
            transport_type: selectedTransport.transport_type,
            route_from: selectedRoute.start_location,
            route_to: selectedRoute.end_location,
            departure_time: formatTime(transportForm.value.departure_time),
            notes: `مسار: ${selectedRoute.route_name}`,
            driver_id: selectedTransport.driver_id
        }

        await transportsStore.addTransport(payload)
        toast.addToast('تم إضافة خدمة النقل للرحلة', 'success')
        isTransportDialogOpen.value = false
        await tripsStore.fetchTrips()
    } catch (err) {
        console.error('Save transport failed:', err)
        toast.addToast(transportsStore.error || 'فشل إضافة النقل', 'error')
    }
}

const removeLink = async (trip, hotelId) => {
  try {
    await hotelsStore.unlinkHotelFromTrip(trip.id, hotelId)
    // Refresh local trip data immediately or wait for fetch
    trip.linked_accommodations = trip.linked_accommodations.filter(l => l.hotelId !== hotelId)
    toast.addToast('تم حذف ربط الفندق بنجاح', 'success')
  } catch (err) {
    console.error('Failed to unlink hotel:', err)
    // Even if API fails, we filter locally to give user feedback, 
    // but usually better to show error
    toast.addToast('حدث خطأ أثناء حذف الربط', 'error')
  }
}

const getStatusBadge = (status) => {
    switch(String(status).toUpperCase()) {
        case 'ONGOING':
        case 'ACTIVE': return { label: 'نشطة', variant: 'success' }
        case 'CANCELLED': return { label: 'ملغاة', variant: 'destructive' }
        case 'PLANNED':
        case 'SCHEDULED': return { label: 'مجدولة', variant: 'default' }
        case 'COMPLETED': return { label: 'مكتملة', variant: 'outline' }
        default: return { label: status, variant: 'outline' }
    }
}

const openTripExport = (trip) => {
    tripToExport.value = trip
    isTripExportOpen.value = true
}

const handleTripExport = async (format) => {
    if (!tripToExport.value) return
    
    if (format === 'PDF') isExportingPDF.value = true
    else isExportingExcel.value = true

    // Wait for DOM and component state to settle
    await new Promise(resolve => setTimeout(resolve, 500))

    try {
        const trip = tripToExport.value
        const title = `بيان الرحلة ${trip.flight_number} - ${trip.airline}`
        const headers = ['المعلومة', 'التفاصيل']
        const data = [
            ['رقم الرحلة', trip.flight_number],
            ['شركة الطيران', trip.airline],
            ['المسار', trip.route],
            ['تاريخ البدء', trip.start_date],
            ['تاريخ الانتهاء', trip.end_date],
            ['الباقة', trip.packageName],
            ['الحالة', getStatusBadge(trip.status).label]
        ]

        // Adding stages/milestones to the report
        if (trip.stages && trip.stages.length > 0) {
            trip.stages.forEach((stage, index) => {
                data.push([`المرحلة ${index + 1}`, `${stage.title} (${stage.time})`])
            })
        }

        console.log('TRIP EXPORT DEBUG:', { flight: trip.flight_number, rows: data.length })

        if (format === 'PDF') {
            await exportService.exportToPDF(title, headers, data, `trip_${trip.flight_number}`)
        } else {
            const excelData = data.map(row => ({ 'المعلومة': row[0], 'التفاصيل': row[1] }))
            exportService.exportToExcel(excelData, `trip_${trip.flight_number}`)
        }
    } catch (error) {
        console.error('Trip export failed:', error)
        alert('حدث خطأ أثناء تصدير الرحلة: ' + error.message)
    } finally {
        isExportingPDF.value = false
        isExportingExcel.value = false
        isTripExportOpen.value = false
    }
}

</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">إدارة الرحلات والحجوزات</h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <Plane class="h-4 w-4 text-[#D4AF37]" />
            تنفيذ برامج العمرة وربطها بالباقات والسكن
        </p>
      </div>

      <Button 
        v-if="authStore.isAdmin"
        @click="openAddTrip"
        class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 px-8 shadow-xl font-black text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
      >
        <Plus class="h-6 w-6" />
        إنشاء رحلة جديدة
      </Button>
    </div>

    <!-- SEARCH & INFO -->
    <div class="flex flex-col md:flex-row gap-6 items-center">
        <div class="relative flex-1 group">
            <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
            <Input 
                v-model="searchQuery"
                placeholder="بحث برقم الرحلة، الباقة، أو المسار..." 
                class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-md font-bold shadow-lg shadow-[#E6D2B5]/5"
            />
        </div>
        <Badge variant="outline" class="h-14 px-6 rounded-2xl border-[#E6D2B5] text-[#3E2723] font-black bg-white/40">
            إجمالي الرحلات النشطة: {{ trips.filter(t => t.status !== 'CANCELLED').length }}
        </Badge>
    </div>

    <!-- TRIPS GRID -->
    <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
      <Card v-for="trip in filteredTrips" :key="trip.id" 
            :class="[
                'bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col group transition-all duration-500',
                trip.status === 'CANCELLED' ? 'opacity-70 grayscale-[0.5]' : 'hover:shadow-[0_30px_60px_rgba(62,39,35,0.08)]'
            ]">
        <CardHeader class="pb-2">
          <div class="flex justify-between items-start">
            <div class="flex gap-2">
                <div class="p-3 bg-[#3E2723]/5 rounded-2xl border border-[#E6D2B5]/20">
                    <Plane class="h-6 w-6 text-[#3E2723]" />
                </div>
                <Badge :variant="getStatusBadge(trip.status).variant" class="h-8 px-4 rounded-xl font-black">
                    {{ getStatusBadge(trip.status).label }}
                </Badge>
                <Badge v-if="trip.status === 'CANCELLED'" variant="destructive" class="h-8 px-4 rounded-xl font-black animate-pulse">
                    ملغاة
                </Badge>
            </div>
            
            <DropdownMenu v-if="authStore.isAdmin || authStore.isSupervisor">
              <DropdownMenuTrigger as-child>
                <Button variant="ghost" size="icon" class="rounded-xl hover:bg-[#E6D2B5]/20">
                  <MoreVertical class="h-5 w-5 text-[#3E2723]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-56 p-2 rounded-2xl border-[#E6D2B5]/40 bg-white/95 backdrop-blur-xl">
                <DropdownMenuItem 
                  @click="openEditTrip(trip)" 
                  class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5">
                  <Info class="h-4 w-4 text-[#D4AF37]" />
                  <span class="font-black">عرض التفاصيل</span>
                </DropdownMenuItem>
                
                <template v-if="authStore.isAdmin && trip.status !== 'CANCELLED'">
                    <DropdownMenuSeparator class="my-2 bg-[#E6D2B5]/20" />
                    <DropdownMenuItem 
                      @click="openEditTrip(trip)" 
                      class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5">
                      <Edit2 class="h-4 w-4 text-[#D4AF37]" />
                      <span class="font-black">تعديل وتكوين الرحلة</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="confirmCancelTrip(trip)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-red-50 text-red-600 font-black">
                    <XCircle class="h-4 w-4" />
                    إلغاء الرحلة
                    </DropdownMenuItem>
                </template>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div class="mt-4">
             <div class="flex items-center gap-2 mb-1 text-[10px] font-black text-[#C3A988] uppercase tracking-widest">
                 <PackageIcon class="h-3 w-3" />
                 {{ trip.packageName }}
             </div>
             <CardTitle class="text-xl font-black text-[#3E2723]">{{ trip.flight_number }} - {{ trip.airline }}</CardTitle>
             <CardDescription class="text-[#8D6E63] font-bold text-sm mt-1 flex items-center gap-2">
                <MapPin class="h-3 w-3 text-[#D4AF37]" />
                {{ trip.route }}
             </CardDescription>
          </div>
        </CardHeader>

        <CardContent class="flex-grow pt-4 space-y-4">
          <!-- Dates -->
          <div class="flex items-center justify-between p-4 bg-white/40 rounded-2xl border border-[#E6D2B5]/20 shadow-inner">
             <div class="flex flex-col gap-1">
                <span class="text-[9px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ البدء</span>
                <span class="text-xs font-black text-[#3E2723]">{{ trip.start_date }}</span>
             </div>
             <ArrowRightLeft class="h-4 w-4 text-[#E6D2B5]" />
             <div class="flex flex-col gap-1 text-left">
                <span class="text-[9px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ الانتهاء</span>
                <span class="text-xs font-black text-[#3E2723]">{{ trip.end_date }}</span>
             </div>
          </div>

          <!-- Milestones/Stages -->
          <div v-if="trip.stages.length > 0" class="space-y-3">
             <h4 class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest flex items-center gap-2 px-2">
                <Flag class="h-3 w-3" />
                المراحل والجدول الزمني
             </h4>
             <div class="space-y-2 max-h-[150px] overflow-y-auto px-1 custom-scroll">
                <div v-for="stage in trip.stages" :key="stage.activity_id" 
                       class="p-4 bg-white/60 rounded-xl border border-[#E6D2B5]/20 flex items-start gap-3 group/item">
                   <div class="flex flex-col min-w-0 flex-1">
                      <div class="flex items-center justify-between mb-0.5">
                        <span class="text-[13px] font-black text-[#3E2723]">{{ stage.activity_type }}</span>
                        <span class="text-[9px] text-[#8D6E63] font-black">{{ stage.activity_date }} | {{ stage.activity_time }}</span>
                      </div>
                      <div v-if="stage.location" class="flex items-center gap-1.5 text-[9px] font-bold text-[#C3A988]">
                        <MapPin class="h-3 w-3" /> {{ stage.location }}
                      </div>
                   </div>
                </div>
             </div>
          </div>

          <!-- Linked Accommodation -->
          <div class="space-y-3 pt-2">
            <h4 class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest flex items-center gap-2 px-2">
                <Hotel class="h-3 w-3" />
                السكن المرتبط
            </h4>
            
            <div v-if="trip.linked_accommodations.length > 0" class="px-1">
                <div v-for="link in trip.linked_accommodations" :key="link.hotelId" 
                        class="p-3 bg-gradient-to-l from-[#3E2723]/5 to-transparent rounded-xl border border-[#E6D2B5]/20 flex items-center justify-between group/link mb-2">
                    <div class="flex flex-col gap-1">
                        <span class="text-xs font-black text-[#3E2723]">{{ link.hotelName }}</span>
                        <div class="flex flex-wrap gap-1">
                            <Badge v-for="room in link.rooms" :key="room" variant="secondary" class="text-[8px] h-4 bg-white/80 text-[#3E2723] px-1 font-bold border border-[#E6D2B5]/40">
                            {{ room }}
                            </Badge>
                        </div>
                    </div>
                </div>
            </div>
            <div v-else class="text-[10px] font-bold text-[#C3A988] italic text-center py-4 bg-[#3E2723]/5 rounded-xl border border-dashed border-[#E6D2B5]/40">
                لم يتم تحديد سكن بعد
            </div>
          </div>

          <!-- Linked Transports -->
          <div class="space-y-3 pt-2">
            <h4 class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest flex items-center gap-2 px-2">
                <Truck class="h-3 w-3" />
                خدمات النقل
            </h4>
            
            <div v-if="trip.transports && trip.transports.length > 0" class="px-1 space-y-2">
                <div v-for="transport in trip.transports" :key="transport.id" 
                        class="p-3 bg-white/60 rounded-xl border border-[#E6D2B5]/20 flex flex-col gap-2 group/transport">
                    
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <div class="h-6 w-6 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center">
                                <Truck class="h-3 w-3 text-[#D4AF37]" />
                            </div>
                            <span class="text-xs font-black text-[#3E2723]">{{ transport.transport_type }}</span>
                        </div>
                        <span class="text-[9px] font-bold text-[#8D6E63]">{{ transport.driver_name }}</span>
                    </div>

                    <div class="flex items-center gap-2 text-[10px] font-bold text-[#3E2723] bg-[#3E2723]/5 p-2 rounded-lg">
                        <MapPin class="h-3 w-3 text-[#C3A988]" />
                        <span class="truncate">{{ transport.route_name }}</span>
                    </div>

                    <div v-if="transport.departure_time" class="flex justify-between items-center px-1">
                        <div class="flex flex-col">
                            <span class="text-[8px] text-[#C3A988]">المغادرة</span>
                            <span class="text-[9px] font-black text-[#3E2723]">{{ new Date(transport.departure_time).toLocaleTimeString('ar-SA', {hour: '2-digit', minute:'2-digit'}) }}</span>
                        </div>
                        <div class="h-px w-8 bg-[#E6D2B5]/40"></div>
                        <div class="flex flex-col text-left">
                            <span class="text-[8px] text-[#C3A988]">الوصول</span>
                            <span class="text-[9px] font-black text-[#3E2723]">{{ transport.arrival_time ? new Date(transport.arrival_time).toLocaleTimeString('ar-SA', {hour: '2-digit', minute:'2-digit'}) : '--:--' }}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div v-else class="text-[10px] font-bold text-[#C3A988] italic text-center py-4 bg-[#3E2723]/5 rounded-xl border border-dashed border-[#E6D2B5]/40">
                لم يتم إضافة خدمات نقل
            </div>
          </div>
        </CardContent>

        <CardFooter class="pt-2 pb-6 px-6">
            <Button variant="outline" @click="openEditTrip(trip)" class="w-full h-12 border-[#E6D2B5] text-[#3E2723] font-black rounded-xl hover:bg-[#E6D2B5]/20 gap-2 shadow-sm">
                <Info class="h-5 w-5 text-[#D4AF37]" />
                عرض تفاصيل الرحلة كاملة
            </Button>
        </CardFooter>
      </Card>
    </div>

    <!-- TRIP EDIT DIALOG -->
    <Dialog v-model:open="isTripEditing">
      <DialogContent class="max-w-4xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right flex flex-col h-[90vh]">
        <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg flex-shrink-0">
          <DialogTitle class="text-3xl font-black text-[#3E2723]">{{ tripDialogMode === 'ADD' ? 'إنشاء رحلة طيران جديدة' : 'تحديث بيانات الرحلة' }}</DialogTitle>
          <DialogDescription class="font-bold text-[#8D6E63] mt-2">ربط الرحلة بباقة محددة وتحديد مراحل التنفيذ والجدول الزمني</DialogDescription>
        </DialogHeader>


        <div v-if="currentTrip" class="p-10 flex-grow mb-20 overflow-y-auto custom-scroll">
          <Tabs defaultValue="info" class="w-full">
            <TabsList class="grid w-full grid-cols-4 mb-8 h-14 bg-[#E6D2B5]/20 rounded-2xl p-1">
              <TabsTrigger value="info" class="rounded-xl h-12 font-black text-xs data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
                <Info class="w-3.5 h-3.5 ml-1.5" /> الأساسية
              </TabsTrigger>
              <TabsTrigger value="activities" class="rounded-xl h-12 font-black text-xs data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
                <Activity class="w-3.5 h-3.5 ml-1.5" /> الأنشطة
              </TabsTrigger>
              <TabsTrigger value="transport" class="rounded-xl h-12 font-black text-xs data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
                <Truck class="w-3.5 h-3.5 ml-1.5" /> النقل
              </TabsTrigger>
              <TabsTrigger value="housing" class="rounded-xl h-12 font-black text-xs data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
                <Hotel class="w-3.5 h-3.5 ml-1.5" /> السكن
              </TabsTrigger>
            </TabsList>

            <!-- TAB 1: BASIC INFO -->
            <TabsContent value="info" class="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
               <h3 class="text-xl font-black text-[#3E2723] border-r-4 border-[#D4AF37] pr-4 leading-none mb-6">البيانات الأساسية</h3>
               <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <div class="space-y-2 lg:col-span-3">
                     <Label class="font-black text-[#3E2723] mr-1">اسم الرحلة (التعريفي)</Label>
                     <Input v-model="currentTrip.trip_name" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                 </div>
                 <div class="space-y-2">
                     <Label class="font-black text-[#3E2723] mr-1">رقم الرحلة</Label>
                     <Input v-model="currentTrip.flight_number" :disabled="!authStore.isAdmin" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                 </div>
                 <div class="space-y-2">
                     <Label class="font-black text-[#3E2723] mr-1">شركة الطيران</Label>
                     <Input v-model="currentTrip.airline" :disabled="!authStore.isAdmin" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                 </div>
                 <div class="space-y-2">
                     <Label class="font-black text-[#3E2723] mr-1">تاريخ البدء</Label>
                     <Input v-model="currentTrip.start_date" type="date" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                 </div>
                 <div class="space-y-2">
                     <Label class="font-black text-[#3E2723] mr-1">الحالة</Label>
                     <select v-model="currentTrip.status" class="w-full h-14 bg-white border-[#E6D2B5]/60 rounded-2xl px-4 font-black outline-none border">
                         <option value="PLANNED">مجدولة (Planned)</option>
                         <option value="ONGOING">نشطة (Ongoing)</option>
                         <option value="COMPLETED">مكتملة (Completed)</option>
                         <option value="CANCELLED">ملغاة (Cancelled)</option>
                     </select>
                 </div>
               </div>
            </TabsContent>

            <!-- TAB 2: ACTIVITIES (STAGE MANAGEMENT) -->
            <TabsContent value="activities" class="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
               <div class="flex items-center justify-between border-r-4 border-[#D4AF37] pr-4 h-8 mb-6">
                  <h3 class="text-xl font-black text-[#3E2723] leading-none">برنامج الزيارات والأنشطة</h3>
                  <Button @click="openActivityPicker" class="bg-[#3E2723] text-[#E6D2B5] rounded-xl h-10 px-4 font-black flex items-center gap-2 shadow-lg">
                      <Plus class="h-4 w-4" /> إضافة من المستودع
                  </Button>
               </div>
               <div class="space-y-4 max-h-[400px] overflow-y-auto custom-scroll pr-2">
                  <div v-for="(stage, index) in currentTrip.stages" :key="stage.activity_id" 
                       class="flex flex-col gap-4 p-5 bg-white border border-[#E6D2B5]/40 rounded-[2rem] group transition-all hover:border-[#D4AF37]">
                      <div class="flex items-center justify-between">
                           <Badge variant="outline" class="h-7 px-3 rounded-lg border-[#D4AF37]/30 text-[#3E2723] font-black bg-[#D4AF37]/5 text-[10px]">النشاط #{{ index + 1 }}</Badge>
                          <Button @click="removeStage(index)" variant="ghost" size="icon" class="h-8 w-8 text-red-400 hover:text-red-700 rounded-xl">
                            <Trash2 class="h-4 w-4" />
                          </Button>
                      </div>
                      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="md:col-span-2">
                            <Label class="font-black text-[#3E2723] text-[10px] mr-1">اسم النشاط</Label>
                            <Input v-model="stage.activity_type" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white font-bold" />
                        </div>
                        <div>
                            <Label class="font-black text-[#3E2723] text-[10px] mr-1">الوقت</Label>
                            <Input v-model="stage.activity_time" type="time" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white font-bold" />
                        </div>
                         <div>
                            <Label class="font-black text-[#3E2723] text-[10px] mr-1">الموقع</Label>
                            <Input v-model="stage.location" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white font-bold" />
                        </div>
                      </div>
                  </div>
               </div>
            </TabsContent>

            <!-- TAB 3: TRANSPORTATION LOGISTICS -->
            <TabsContent value="transport" class="space-y-6 animate-in fade-in slide-in-from-left-4 duration-300">
                <div class="flex items-center justify-between border-r-4 border-[#D4AF37] pr-4 h-8 mb-6">
                    <h3 class="text-xl font-black text-[#3E2723] leading-none">إدارة النقل والمواصلات</h3>
                    <Button @click="openTransportDialog" class="bg-[#3E2723] text-[#E6D2B5] rounded-xl h-10 px-4 font-black flex items-center gap-2 shadow-lg">
                        <Plus class="h-4 w-4" /> إضافة خدمة نقل
                    </Button>
                </div>
                <div v-if="currentTrip.transports && currentTrip.transports.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card v-for="transport in currentTrip.transports" :key="transport.id" class="bg-white border-[#E6D2B5]/40 rounded-2xl p-4 shadow-sm">
                        <div class="flex items-center gap-3">
                            <div class="h-10 w-10 rounded-xl bg-[#3E2723]/5 flex items-center justify-center">
                                <Truck class="h-5 w-5 text-[#3E2723]" />
                            </div>
                            <div>
                                <h4 class="font-black text-[#3E2723] text-sm">{{ transport.transport_type }}</h4>
                                <p class="text-[10px] font-bold text-[#8D6E63]">{{ transport.route_name }}</p>
                            </div>
                        </div>
                    </Card>
                </div>
                <div v-else class="text-center py-10 opacity-50 italic text-sm">لم يتم تخصيص مركبات لهذه الرحلة</div>
            </TabsContent>

            <!-- TAB 4: ACCOMMODATION / HOUSING -->
            <TabsContent value="housing" class="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div class="flex items-center justify-between border-r-4 border-[#D4AF37] pr-4 h-8 mb-6">
                    <h3 class="text-xl font-black text-[#3E2723] leading-none">إدارة السكن والفنادق ({{ currentTrip.linked_accommodations?.length || 0 }})</h3>
                    <Button @click="openLinkingDialog(currentTrip)" class="bg-[#3E2723] text-[#E6D2B5] rounded-xl h-10 px-4 font-black flex items-center gap-2 shadow-lg hover:scale-105 transition-all">
                        <Hotel class="h-4 w-4" /> إضافة فندق جديد
                    </Button>
                </div>

                <div v-if="currentTrip.linked_accommodations && currentTrip.linked_accommodations.length > 0" class="space-y-4">
                    <div v-for="link in currentTrip.linked_accommodations" :key="link.hotelId" 
                         class="bg-white/60 backdrop-blur-md border border-[#E6D2B5]/40 rounded-[2rem] p-6 shadow-sm group hover:shadow-md transition-all">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div class="flex items-center gap-4">
                                <div class="h-12 w-12 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center border border-[#D4AF37]/20">
                                    <Hotel class="h-6 w-6 text-[#D4AF37]" />
                                </div>
                                <div>
                                    <h4 class="text-lg font-black text-[#3E2723]">{{ link.hotelName }}</h4>
                                    <div class="flex items-center gap-2 mt-1">
                                        <MapPin class="h-3 w-3 text-[#C3A988]" />
                                        <span class="text-[10px] font-bold text-[#8D6E63]">{{ link.city || 'المدينة المنورة' }}</span>
                                    </div>
                                </div>
                            </div>

                            <div class="flex items-center gap-8 bg-[#3E2723]/5 p-3 rounded-2xl border border-[#E6D2B5]/20">
                                <div class="flex flex-col">
                                    <span class="text-[8px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ الدخول</span>
                                    <span class="text-xs font-black text-[#3E2723]">{{ link.check_in || '---' }}</span>
                                </div>
                                <ArrowRightLeft class="h-3 w-3 text-[#E6D2B5]" />
                                <div class="flex flex-col">
                                    <span class="text-[8px] font-black text-[#C3A988] uppercase tracking-tighter">تاريخ الخروج</span>
                                    <span class="text-xs font-black text-[#3E2723]">{{ link.check_out || '---' }}</span>
                                </div>
                            </div>

                            <Button @click="removeLink(currentTrip, link.hotelId)" variant="ghost" size="icon" class="h-10 w-10 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                                <Trash2 class="h-5 w-5" />
                            </Button>
                        </div>

                        <div v-if="link.rooms && link.rooms.length > 0" class="mt-4 flex flex-wrap gap-2 pt-4 border-t border-[#E6D2B5]/20">
                             <Badge v-for="room in link.rooms" :key="room" variant="outline" class="bg-white border-[#E6D2B5] text-[#3E2723] text-[9px] font-black px-3 rounded-lg">
                                 غرفة: {{ room }}
                             </Badge>
                        </div>
                    </div>
                </div>
                <div v-else class="text-center py-16 bg-[#3E2723]/5 rounded-[2.5rem] border border-dashed border-[#E6D2B5] text-[#C3A988] font-bold italic text-sm">
                    لا يوجد فندق مرتبط حالياً بهذا البرنامج.
                    <br>
                    <span class="text-[10px] opacity-70 mt-2 block">اضغط على زر "إضافة فندق" لبدء التخصيص</span>
                </div>
            </TabsContent>


          </Tabs>
        </div>

        <div class="absolute bottom-0 left-0 right-0 p-10 border-t border-[#E6D2B5]/10 bg-white/40 backdrop-blur-xl z-10 flex-shrink-0">
            <div class="flex gap-4 sm:justify-center max-w-3xl mx-auto flex-wrap sm:flex-nowrap">
                <Button v-if="currentTrip" @click="openTripExport(currentTrip)" variant="outline" class="min-w-[150px] rounded-2xl h-14 font-black border-[#E6D2B5] text-[#3E2723] hover:bg-[#3E2723] hover:text-white flex items-center gap-2">
                    <Download class="h-5 w-5" />
                    تصدير الرحلة
                </Button>
                <Button variant="outline" @click="isTripEditing = false" :class="authStore.isAdmin ? 'min-w-[150px]' : 'min-w-[200px]'" class="rounded-2xl h-14 font-black border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/20">{{ authStore.isAdmin ? 'إلغاء' : 'إغلاق التفاصيل' }}</Button>
                <Button v-if="authStore.isAdmin || authStore.isSupervisor" @click="saveTrip" class="min-w-[150px] bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 font-black shadow-2xl transition-all hover:scale-105 active:scale-95">
                    {{ tripDialogMode === 'ADD' ? 'تأكيد إنشاء الرحلة' : 'حفظ التحديثات' }}
                </Button>
            </div>
        </div>
      </DialogContent>
    </Dialog>

    <!-- LINKING DIALOG (Remains similar but refined) -->
    <Dialog v-model:open="isLinkingDialog">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10 text-right">
        <DialogHeader>
          <div class="h-16 w-16 bg-[#D4AF37]/10 rounded-2xl flex items-center justify-center mb-4 mx-auto border border-[#D4AF37]/20">
             <Hotel class="h-10 w-10 text-[#D4AF37]" />
          </div>
          <DialogTitle class="text-2xl font-black text-[#3E2723] text-center">تخصيص السكن للرحلة</DialogTitle>
          <DialogDescription class="text-center font-bold text-[#8D6E63] mt-2">اختيار السكن المعتمد لهذه المجموعة</DialogDescription>
        </DialogHeader>

        <div class="space-y-6 mt-8">
           <!-- Selection Type Toggle -->
            <!-- CASE: Registered Hotel Selection -->
            <div class="space-y-4">
               <div class="grid grid-cols-2 gap-4 mb-4">
                   <div class="space-y-1.5">
                       <Label class="font-black text-[#3E2723] text-[10px]">تاريخ الدخول</Label>
                       <Input v-model="linkForm.check_in" type="date" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white shadow-sm" />
                   </div>
                   <div class="space-y-1.5">
                       <Label class="font-black text-[#3E2723] text-[10px]">تاريخ الخروج</Label>
                       <Input v-model="linkForm.check_out" type="date" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white shadow-sm" />
                   </div>
               </div>

               <div class="space-y-2">
                   <Label class="font-black text-[#3E2723] text-xs">اختر من القائمة</Label>
                   <select v-model="linkForm.accommodation_id" class="w-full h-12 bg-white border-[#E6D2B5]/60 rounded-xl px-4 font-bold outline-none border shadow-sm">
                     <option value="" disabled>--- اختر الفندق من سجل المنشآت ---</option>
                     <option v-for="h in hotelsStore.hotels" :key="h.id" :value="h.id">{{ h.hotel_name }} ({{ h.city }})</option>
                   </select>
               </div>

               <div v-if="selectedHotelRef" class="space-y-4 pt-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                   <Label class="font-black text-[#3E2723] text-xs">الغرف المتاحة</Label>
                   <div class="grid grid-cols-1 gap-2">
                     <div v-for="room in selectedHotelRef.rooms" :key="room.id" 
                           @click="linkForm.selectedRooms.includes(room.room_type) ? linkForm.selectedRooms = linkForm.selectedRooms.filter(r => r !== room.room_type) : linkForm.selectedRooms.push(room.room_type)"
                           :class="[
                             'p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between',
                             linkForm.selectedRooms.includes(room.room_type) ? 'border-[#3E2723] bg-[#3E2723]/5' : 'border-[#E6D2B5]/40 bg-white hover:bg-[#FDFCF5]'
                           ]">
                         <div class="flex items-center gap-2">
                             <Bed class="h-4 w-4" :class="linkForm.selectedRooms.includes(room.room_type) ? 'text-[#3E2723]' : 'text-[#C3A988]'" />
                             <span class="text-xs font-bold">{{ room.room_type }} - {{ room.room_number }}</span>
                         </div>
                         <div v-if="linkForm.selectedRooms.includes(room.room_type)" class="h-4 w-4 rounded-full bg-[#3E2723] flex items-center justify-center text-white text-[8px]">✓</div>
                     </div>
                   </div>
               </div>
            </div>
        </div>

        <DialogFooter class="mt-10 gap-4 sm:justify-center">
           <Button variant="ghost" @click="isLinkingDialog = false" class="font-black rounded-xl h-12 px-6">تراجع</Button>
           <Button 
                @click="saveLink" 
                :disabled="!linkForm.accommodation_id || linkForm.selectedRooms.length === 0" 
                class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black rounded-xl h-12 shadow-lg"
            >
                تثبيت الربط السكني
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- TRANSPORT DIALOG -->
    <Dialog v-model:open="isTransportDialogOpen">
      <DialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10 text-right">
        <DialogHeader>
          <div class="h-16 w-16 bg-[#D4AF37]/10 rounded-2xl flex items-center justify-center mb-4 mx-auto border border-[#D4AF37]/20">
             <Truck class="h-10 w-10 text-[#D4AF37]" />
          </div>
          <DialogTitle class="text-2xl font-black text-[#3E2723] text-center">إضافة خدمات النقل</DialogTitle>
          <DialogDescription class="text-center font-bold text-[#8D6E63] mt-2">تخصيص مركبة ومسار لهذه الرحلة</DialogDescription>
        </DialogHeader>

        <div class="space-y-6 mt-8">
            <div class="space-y-1.5">
                <Label class="font-black text-[#3E2723] text-xs">المركبة</Label>
                <select v-model="transportForm.transport_id" class="w-full h-12 bg-white border-[#E6D2B5]/60 rounded-xl px-4 font-bold outline-none border shadow-sm text-xs">
                    <option value="" disabled>--- اختر المركبة ---</option>
                    <option v-for="t in transports" :key="t.id" :value="t.id || t.transport_id">
                        {{ t.transport_type }} | {{ t.driver?.name || 'بدون سائق' }}
                    </option>
                </select>
            </div>
            <div class="space-y-1.5">
                <Label class="font-black text-[#3E2723] text-xs">المسار</Label>
                <select v-model="transportForm.route_id" class="w-full h-12 bg-white border-[#E6D2B5]/60 rounded-xl px-4 font-bold outline-none border shadow-sm text-xs">
                    <option value="" disabled>--- اختر المسار ---</option>
                    <option v-for="r in routes" :key="r.id" :value="r.id || r.route_id">
                        {{ r.route_name }} ({{ r.start_location }} - {{ r.end_location }})
                    </option>
                </select>
            </div>
             <div class="grid grid-cols-2 gap-4">
                <div class="space-y-1.5">
                    <Label class="font-black text-[#3E2723] text-xs">وقت المغادرة</Label>
                    <Input v-model="transportForm.departure_time" type="datetime-local" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white font-bold text-xs" />
                </div>
                <div class="space-y-1.5">
                    <Label class="font-black text-[#3E2723] text-xs">وقت الوصول</Label>
                    <Input v-model="transportForm.arrival_time" type="datetime-local" class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white font-bold text-xs" />
                </div>
            </div>
        </div>

        <DialogFooter class="mt-10 gap-4 sm:justify-center">
           <Button variant="ghost" @click="isTransportDialogOpen = false" class="font-black rounded-xl h-12 px-6">إلغاء</Button>
           <Button 
                @click="saveTransportToTrip" 
                :disabled="!transportForm.transport_id || !transportForm.route_id" 
                class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black rounded-xl h-12 shadow-lg"
            >
                إضافة النقل
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- CANCELLATION ALERT (FR63) -->
    <AlertDialog v-model:open="isTripCancelling">
      <AlertDialogContent class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <div class="p-10">
          <div class="mx-auto h-20 w-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
            <XCircle class="h-10 w-10 text-red-500" />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle class="text-2xl font-black text-[#3E2723] text-center">تأكيد إلغاء الرحلة</AlertDialogTitle>
            <AlertDialogDescription class="text-center font-bold text-[#8D6E63] mt-4 leading-relaxed line-clamp-3">
              هل أنت متأكد من إلغاء الرحلة المميزة برقم <span class="text-[#3E2723] font-black underline">{{ tripToCancel?.flight_number }}</span>؟ 
              سيتم تغيير حالة الرحلة إلى "ملغاة" وسيتم إخطار كافة الأطراف المعنية.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div class="flex gap-4 mt-10 justify-center flex-row-reverse">
              <AlertDialogAction @click="cancelTrip" class="min-w-[140px] h-14 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black shadow-lg">إلغاء الرحلة فوراً</AlertDialogAction>
              <AlertDialogCancel @click="isTripCancelling = false" class="min-w-[140px] h-14 bg-white border-[#E6D2B5] text-[#3E2723] rounded-2xl font-black transition-all hover:bg-[#E6D2B5]/10">تراجع</AlertDialogCancel>
          </div>
        </div>
      </AlertDialogContent>
    </AlertDialog>




    <!-- TRIP EXPORT FORMAT MODAL (SMALL & CENTERED) -->
    <Dialog v-model:open="isTripExportOpen">
      <DialogContent class="max-w-xs bg-white border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-8 overflow-hidden text-center">
        <DialogHeader class="mb-6">
            <div class="mx-auto h-16 w-16 bg-[#3E2723] rounded-3xl flex items-center justify-center shadow-xl mb-4 rotate-3 group-hover:rotate-6 transition-transform">
                <FileText class="h-8 w-8 text-[#D4AF37]" />
            </div>
            <DialogTitle class="text-2xl font-black text-[#3E2723]">تصدير بيانات الرحلة</DialogTitle>
            <DialogDescription class="text-[#8D6E63] font-bold text-xs mt-2 text-center">
                {{ tripToExport?.flight_number }} - {{ tripToExport?.airline }}
            </DialogDescription>
        </DialogHeader>

        <div class="grid grid-cols-1 gap-4">
            <Button 
                @click="handleTripExport('PDF')"
                class="h-14 rounded-2xl bg-[#3E2723] text-white hover:bg-black font-black text-[15px] shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
            >
                <FileText class="h-5 w-5 text-[#D4AF37]" />
                مستند PDF رسمي
            </Button>
            <Button 
                @click="handleTripExport('Excel')"
                variant="outline"
                class="h-14 rounded-2xl border-2 border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/20 font-black text-[15px] transition-all active:scale-95 flex items-center justify-center gap-2"
            >
                <TrendingUp class="h-5 w-5 text-[#D4AF37]" />
                جدول Excel
            </Button>
        </div>

        <button @click="isTripExportOpen = false" class="mt-6 text-[#C3A988] hover:text-[#3E2723] text-xs font-black transition-colors uppercase tracking-widest">
            تراجع
        </button>
      </DialogContent>
    </Dialog>

    <!-- PROCESSING MODAL -->
    <Dialog :open="isExportingPDF || isExportingExcel">
      <DialogContent class="max-w-[280px] bg-[#3E2723] border-[#D4AF37]/30 rounded-[2rem] shadow-2xl p-8 overflow-hidden text-center outline-none">
        <div class="flex flex-col items-center gap-6 py-4">
            <div class="relative">
                <FileText class="h-10 w-10 text-[#D4AF37]" />
            </div>
            <div class="space-y-2">
                <h3 class="text-xl font-black text-white">جاري المعالجة...</h3>
                <p class="text-[#E6D2B5] text-[10px] font-bold uppercase tracking-widest leading-relaxed text-center">
                    يتم الآن تحضير التقرير <br/> يرجى الانتظار لحفظ الملف
                </p>
            </div>
        </div>
      </DialogContent>
    </Dialog>

    <!-- ACTIVITY PICKER DIALOG -->
    <Dialog v-model:open="isActivityPickerOpen">
        <DialogContent class="max-w-2xl bg-[#FDFCF5] border-none rounded-[3rem] p-0 shadow-2xl text-right overflow-hidden animate-in zoom-in duration-300">
            <div class="bg-[#3E2723] px-10 py-8">
                <div class="flex items-center justify-between">
                    <div>
                        <DialogTitle class="text-2xl font-black text-[#E6D2B5]">مستودع الأنشطة والزيارات</DialogTitle>
                        <DialogDescription class="text-[10px] font-bold text-[#D4AF37] uppercase tracking-[0.2em] mt-1">Predefined Activity Registry</DialogDescription>
                    </div>
                    <div class="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/5">
                        <Activity class="h-6 w-6 text-[#D4AF37]" />
                    </div>
                </div>
            </div>

            <div class="p-8">
                <div class="relative mb-6">
                    <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988]" />
                    <Input v-model="activitySearchQuery" placeholder="بحث باسم النشاط أو الموقع..." class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white shadow-sm font-bold" />
                </div>

                <div class="max-h-[400px] overflow-y-auto custom-scroll pr-2 space-y-3">
                    <div v-for="a in filteredRegistryActivities" :key="a.id" 
                         @click="selectFromRegistry(a)"
                         class="group flex items-center justify-between p-5 bg-white border border-[#E6D2B5]/40 rounded-2xl hover:border-[#D4AF37] hover:bg-[#3E2723]/5 cursor-pointer transition-all active:scale-[0.98]">
                        <div class="flex items-center gap-4">
                            <div class="h-12 w-12 rounded-xl bg-[#3E2723]/5 flex items-center justify-center group-hover:bg-[#3E2723] transition-colors">
                                <Activity class="h-5 w-5 text-[#3E2723] group-hover:text-[#D4AF37]" />
                            </div>
                            <div>
                                <h4 class="font-black text-[#3E2723] group-hover:translate-x-[-4px] transition-transform">{{ a.title }}</h4>
                                <div class="flex items-center gap-2 mt-1">
                                    <MapPin class="h-3 w-3 text-[#D4AF37]" />
                                    <span class="text-[10px] font-bold text-[#8D6E63]">{{ a.location }}</span>
                                </div>
                            </div>
                        </div>
                        <Button variant="ghost" size="icon" class="rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <Plus class="h-5 w-5 text-[#D4AF37]" />
                        </Button>
                    </div>

                    <div v-if="filteredRegistryActivities.length === 0" class="text-center py-10 opacity-40 italic font-bold">
                        لا توجد أنشطة متطابقة في المستودع حالياً.
                    </div>
                </div>
            </div>

            <div class="p-8 bg-white/20 border-t border-[#E6D2B5]/10 text-center">
                <Button variant="outline" @click="isActivityPickerOpen = false" class="rounded-xl px-8 font-black border-[#E6D2B5] h-12">
                    إلغاء النافذة
                </Button>
            </div>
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

@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }
@keyframes slide-in-from-right { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes slide-in-from-top { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
.slide-in-from-right-4 { animation-name: slide-in-from-right; }
.slide-in-from-top-4 { animation-name: slide-in-from-top; }

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
