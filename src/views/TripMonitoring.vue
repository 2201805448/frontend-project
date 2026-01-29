<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useTripsStore } from '@/stores/trips'
import { useUsersStore } from '@/stores/users'
import { groupService } from '@/services/groupService'
import { tripChatService } from '@/services/tripChatService'
import { storeToRefs } from 'pinia'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  Activity, 
  MapPin, 
  Clock, 
  MessageSquare, 
  User, 
  Users,
  CheckCircle2, 
  PlayCircle,
  AlertCircle,
  Search,
  ClipboardCheck,
  History,
  Send,
  FileCheck,
  BarChart3,
  TrendingUp,
  UserCheck,
  UserX,
  CheckSquare,
  XCircle,
  StickyNote
} from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'

const authStore = useAuthStore()
const tripsStore = useTripsStore()
const usersStore = useUsersStore()
const toastStore = useToastStore()
const { trips } = storeToRefs(tripsStore)

const activeTab = ref('live')
const searchQuery = ref('')
const myPilgrims = ref([])
const isLoading = ref(false)

// Broadcast Dialog State
const isBroadcastOpen = ref(false)
const broadcastTripId = ref(null)
const broadcastMessage = ref('')

// Attendance/Note Dialog State
const isNoteDialogOpen = ref(false)
const selectedCategory = ref('NOTE') // 'NOTE' or 'ATTENDANCE'
const selectedPilgrimId = ref('')
const pilgrimNote = ref('')
const attendanceStatus = ref('ARRIVAL') // ARRIVAL, DEPARTURE, ABSENT

onMounted(async () => {
    isLoading.value = true
    try {
        await tripsStore.fetchTrips()
        const data = await groupService.getMyPilgrims()
        myPilgrims.value = data
    } finally {
        isLoading.value = false
    }
})

// Current Activities (Active or Today's activities)
const currentActivities = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    const list = []
    
    trips.value.forEach(trip => {
        if (authStore.isSupervisor && trip.supervisor_id && trip.supervisor_id !== authStore.user?.id) return;

        if (trip.stages && Array.isArray(trip.stages)) {
            trip.stages.forEach(stage => {
                const isToday = stage.activity_date === today
                const isInProgress = stage.status === 'IN_PROGRESS'
                
                if (isInProgress || isToday) {
                    list.push({
                        ...stage,
                        tripName: trip.trip_name || trip.flight_number,
                        tripId: trip.id
                    })
                }
            })
        }
    })
    
    return list.filter(a => 
        a.activity_type.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        a.location.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
})

const handleStatusUpdate = async (activity, newStatus) => {
    try {
        await tripsStore.updateActivity(activity.activity_id, {
            ...activity,
            status: newStatus
        })
        toastStore.addToast('تم تحديث حالة النشاط بنجاح', 'success')
    } catch (e) {
        toastStore.addToast('فشل تحديث الحالة', 'error')
    }
}

// Broadcast Update
const openBroadcast = (tripId) => {
    broadcastTripId.value = tripId
    broadcastMessage.value = ''
    isBroadcastOpen.value = true
}

const sendBroadcast = async () => {
    if (!broadcastMessage.value.trim() || !broadcastTripId.value) return
    try {
        await tripChatService.sendMessage(broadcastTripId.value, {
            text: `📢 تحديث ميداني: ${broadcastMessage.value}`,
            role: 'SUPERVISOR'
        })
        toastStore.addToast('تم إرسال التحديث بنجاح', 'success')
        broadcastMessage.value = ''
    } catch (e) {
        toastStore.addToast('فشل في إرسال التحديث', 'error')
    }
}

// Attendance & Notes
const openNoteDialog = (type = 'NOTE') => {
    selectedCategory.value = type
    pilgrimNote.value = ''
    isNoteDialogOpen.value = true
}

const submitFieldAction = async () => {
    if (!selectedPilgrimId.value) return
    
    try {
        const pilgrim = myPilgrims.value.find(p => String(p.id) === String(selectedPilgrimId.value))
        
        if (selectedCategory.value === 'NOTE') {
            await groupService.addPilgrimNote(
                selectedPilgrimId.value,
                pilgrimNote.value,
                authStore.user?.full_name || 'Supervisor',
                'FIELD_ACTION'
            )
            toastStore.addToast('تم تسجيل الملاحظة بنجاح', 'success')
        } else {
            await groupService.recordAttendance(
                pilgrim.pilgrim_id, 
                pilgrim.trip_id, 
                attendanceStatus.value,
                pilgrimNote.value
            )
            toastStore.addToast('تم تسجيل التحضير بنجاح', 'success')
        }
        isNoteDialogOpen.value = false
        // Refresh pilgrims
        const data = await groupService.getMyPilgrims()
        myPilgrims.value = data
    } catch (e) {
        toastStore.addToast('فشل تنفيذ العملية', 'error')
    }
}

// Reports Data Summary
const stats = computed(() => {
    const total = myPilgrims.value.length
    const arrived = myPilgrims.value.filter(p => p.attendance_status === 'ARRIVAL').length
    const departed = myPilgrims.value.filter(p => p.attendance_status === 'DEPARTURE').length
    const absent = myPilgrims.value.filter(p => p.attendance_status === 'ABSENT').length
    const pending = total - arrived - departed - absent
    
    return { total, arrived, departed, absent, pending }
})

const getStatusBadge = (status) => {
    switch(status) {
        case 'IN_PROGRESS': return { label: 'جاري التنفيذ', color: 'bg-green-100 text-green-700 border-green-200' }
        case 'DONE': return { label: 'مكتمل', color: 'bg-blue-100 text-blue-700 border-blue-200' }
        case 'CANCELLED': return { label: 'ملغى', color: 'bg-red-100 text-red-700 border-red-200' }
        default: return { label: 'مجدول', color: 'bg-amber-100 text-amber-700 border-amber-200' }
    }
}

</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">متابعة الرحلة الحالية</h1>
        <p class="text-[#8D6E63] font-bold text-sm flex items-center gap-2">
            <ClipboardCheck class="h-4 w-4 text-[#D4AF37]" />
            التنفيذ الميداني، التحضير، وتحديثات الرحلة
        </p>
      </div>

      <div class="flex gap-4">
          <Button @click="openNoteDialog('ATTENDANCE')" class="h-12 px-6 rounded-2xl bg-[#D4AF37] hover:bg-[#B8962E] text-[#3E2723] font-black shadow-lg gap-2">
              <UserCheck class="h-5 w-5" /> تسجيل حضور عام
          </Button>
      </div>
    </div>

    <!-- MAIN TABS -->
    <Tabs v-model="activeTab" class="w-full space-y-8">
      <TabsList class="h-16 w-full max-w-4xl bg-white/40 backdrop-blur-xl border border-[#E6D2B5]/40 rounded-3xl p-1.5 grid grid-cols-4 gap-2">
        <TabsTrigger value="live" class="rounded-2xl font-black text-sm data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
            <Activity class="h-4 w-4 ml-2" /> حالة الأنشطة
        </TabsTrigger>
        <TabsTrigger value="group" class="rounded-2xl font-black text-sm data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
            <Users class="h-4 w-4 ml-2" /> فريقي
        </TabsTrigger>
        <TabsTrigger value="updates" class="rounded-2xl font-black text-sm data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
            <MessageSquare class="h-4 w-4 ml-2" /> تحديثات الرحلة
        </TabsTrigger>
        <TabsTrigger value="reports" class="rounded-2xl font-black text-sm data-[state=active]:bg-[#3E2723] data-[state=active]:text-[#E6D2B5]">
            <BarChart3 class="h-4 w-4 ml-2" /> التقارير والملخص
        </TabsTrigger>
      </TabsList>

      <!-- TAB 1: ACTIVITY STATUS -->
      <TabsContent value="live" class="space-y-8 animate-in fade-in zoom-in duration-500">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div v-if="currentActivities.length === 0" class="col-span-full py-20 text-center space-y-4 bg-white/40 rounded-[3rem] border-2 border-dashed border-[#E6D2B5]">
                <Activity class="h-12 w-12 text-[#C3A988] mx-auto opacity-40" />
                <h3 class="text-xl font-black text-[#3E2723]">لا توجد أنشطة ميدانية نشطة حالياً</h3>
            </div>

            <Card v-for="activity in currentActivities" :key="activity.activity_id" 
                  class="group bg-white/60 backdrop-blur-3xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl overflow-hidden relative transition-all hover:shadow-2xl">
                <div class="absolute top-0 right-0 left-0 h-1.5" :class="activity.status === 'IN_PROGRESS' ? 'bg-green-500' : 'bg-amber-500'"></div>
                
                <CardHeader class="p-8 pb-4">
                  <div class="flex justify-between items-start mb-4">
                    <Badge :class="getStatusBadge(activity.status).color" class="font-black px-4 h-8 rounded-xl border text-[10px]">
                        {{ getStatusBadge(activity.status).label }}
                    </Badge>
                    <h4 class="text-sm font-black text-[#8D6E63]">{{ activity.tripName }}</h4>
                  </div>
                  <CardTitle class="text-2xl font-black text-[#3E2723]">{{ activity.activity_type }}</CardTitle>
                </CardHeader>

                <CardContent class="px-8 pb-8 space-y-6">
                  <div class="flex flex-wrap gap-4 text-[#8D6E63] font-bold text-xs mb-4">
                      <span class="flex items-center gap-1.5"><MapPin class="h-3.5 w-3.5 text-[#D4AF37]" /> {{ activity.location }}</span>
                      <span class="flex items-center gap-1.5"><Clock class="h-3.5 w-3.5 text-[#D4AF37]" /> {{ activity.activity_time }}</span>
                  </div>
                  
                  <div class="bg-[#FDFCF5] p-5 rounded-2xl border border-[#E6D2B5]/30">
                      <p class="text-sm text-[#8D6E63] font-medium leading-relaxed">{{ activity.description || 'لا توجد تعليمات إضافية.' }}</p>
                  </div>

                  <div class="flex gap-4">
                      <Button v-if="activity.status === 'SCHEDULED' || !activity.status" 
                              @click="handleStatusUpdate(activity, 'IN_PROGRESS')"
                              class="flex-1 h-12 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-black gap-2 shadow-lg shadow-green-600/20">
                          <PlayCircle class="h-5 w-5" /> بدء النشاط
                      </Button>
                      <Button v-if="activity.status === 'IN_PROGRESS'" 
                              @click="handleStatusUpdate(activity, 'DONE')"
                              class="flex-1 h-12 rounded-2xl bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black gap-2 shadow-lg">
                          <CheckCircle2 class="h-5 w-5" /> إنهاء النشاط
                      </Button>
                      <Button @click="openBroadcast(activity.tripId)" variant="outline" class="h-12 rounded-2xl border-[#E6D2B5] text-[#3E2723] font-black gap-2 hover:bg-[#E6D2B5]/20">
                          <Send class="h-5 w-5 text-[#D4AF37]" /> تحديث
                      </Button>
                  </div>
                </CardContent>
            </Card>
          </div>
      </TabsContent>

      <!-- TAB 2: MY GROUP -->
      <TabsContent value="group" class="space-y-8 animate-in fade-in zoom-in duration-500">
          <Card class="bg-white/60 border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl overflow-hidden">
              <CardHeader class="p-8 border-b border-[#E6D2B5]/20 bg-white/20">
                  <h3 class="text-2xl font-black text-[#3E2723]">قائمة المعتمرين والمتابعة</h3>
              </CardHeader>
              <CardContent class="p-0">
                  <div class="overflow-x-auto">
                      <table class="w-full text-right">
                          <thead>
                              <tr class="bg-[#FDFCF5] text-[#8D6E63] text-[10px] font-black border-b border-[#E6D2B5]/20">
                                  <th class="px-8 py-5">المعتمر</th>
                                  <th class="px-8 py-5">المجموعة</th>
                                  <th class="px-8 py-5 text-center">التحضير المباشر</th>
                                  <th class="px-8 py-5 text-center">إجراءات</th>
                              </tr>
                          </thead>
                          <tbody>
                              <tr v-for="p in myPilgrims" :key="p.id" class="border-b border-[#E6D2B5]/10 hover:bg-white/40">
                                  <td class="px-8 py-5">
                                      <div class="flex items-center gap-3">
                                          <div class="h-8 w-8 rounded-full bg-[#E6D2B5]/20 flex items-center justify-center">
                                              <User class="h-4 w-4 text-[#3E2723]" />
                                          </div>
                                          <span class="font-black text-sm text-[#3E2723]">{{ p.name }}</span>
                                      </div>
                                  </td>
                                  <td class="px-8 py-5">
                                      <span class="font-bold text-xs text-[#8D6E63]">{{ p.group?.name || '---' }}</span>
                                  </td>
                                  <td class="px-8 py-5">
                                      <div class="flex items-center justify-center gap-1">
                                          <Button @click="() => { selectedPilgrimId = p.id; attendanceStatus = 'ARRIVAL'; submitFieldAction(); }" 
                                                  size="sm" class="h-8 px-3 rounded-lg text-[10px] font-black"
                                                  :variant="p.attendance_status === 'ARRIVAL' ? 'default' : 'outline'"
                                                  :class="p.attendance_status === 'ARRIVAL' ? 'bg-green-600' : 'text-green-600'">وصل</Button>
                                          <Button @click="() => { selectedPilgrimId = p.id; attendanceStatus = 'ABSENT'; submitFieldAction(); }" 
                                                  size="sm" class="h-8 px-3 rounded-lg text-[10px] font-black"
                                                  :variant="p.attendance_status === 'ABSENT' ? 'destructive' : 'outline'"
                                                  :class="p.attendance_status === 'ABSENT' ? '' : 'text-red-500 border-red-200'">غائب</Button>
                                          <Button @click="() => { selectedPilgrimId = p.id; attendanceStatus = 'DEPARTURE'; submitFieldAction(); }" 
                                                  size="sm" class="h-8 px-3 rounded-lg text-[10px] font-black"
                                                  :variant="p.attendance_status === 'DEPARTURE' ? 'secondary' : 'outline'"
                                                  :class="p.attendance_status === 'DEPARTURE' ? 'bg-blue-600 text-white' : 'text-blue-600'">غادر</Button>
                                      </div>
                                  </td>
                                  <td class="px-8 py-5 text-center">
                                      <Button @click="() => { selectedPilgrimId = p.id; openNoteDialog('NOTE') }" variant="ghost" size="icon" class="h-8 w-8 rounded-lg hover:bg-[#3E2723] hover:text-white">
                                          <StickyNote class="h-4 w-4" />
                                      </Button>
                                  </td>
                              </tr>
                          </tbody>
                      </table>
                  </div>
              </CardContent>
          </Card>
      </TabsContent>

      <!-- TAB 3: TRIP UPDATES -->
      <TabsContent value="updates" class="space-y-8 animate-in fade-in zoom-in duration-500">
          <Card class="bg-white/60 border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl p-8 max-w-2xl mx-auto">
              <h3 class="text-2xl font-black text-[#3E2723] mb-6 flex items-center gap-3">
                  <Send class="h-6 w-6 text-[#D4AF37]" /> إرسال تحديث للرحلة
              </h3>
              <div class="space-y-6">
                  <div class="space-y-2">
                      <Label class="font-black text-xs">اختر الرحلة</Label>
                      <Select v-model="broadcastTripId">
                          <SelectTrigger class="h-12 rounded-xl border-[#E6D2B5]/60 bg-white">
                              <SelectValue placeholder="اختر الرحلة..." />
                          </SelectTrigger>
                          <SelectContent dir="rtl">
                              <SelectItem v-for="trip in trips" :key="trip.id" :value="trip.id">
                                  {{ trip.trip_name || trip.flight_number }}
                              </SelectItem>
                          </SelectContent>
                      </Select>
                  </div>
                  <div class="space-y-2">
                      <Label class="font-black text-xs">نص التحديث</Label>
                      <textarea v-model="broadcastMessage" rows="5" class="w-full bg-white border border-[#E6D2B5]/60 rounded-xl p-4 font-bold outline-none text-sm" placeholder="اكتب تعميماً للمعتمرين..."></textarea>
                  </div>
                  <Button @click="sendBroadcast" class="w-full bg-[#3E2723] hover:bg-black text-[#E6D2B5] h-12 rounded-xl font-black shadow-lg">إرسال الآن</Button>
              </div>
          </Card>
      </TabsContent>

      <!-- TAB 4: REPORTS -->
      <TabsContent value="reports" class="space-y-8 animate-in fade-in zoom-in duration-500">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card class="bg-white/40 border-[#E6D2B5]/40 rounded-[2rem] p-6 shadow-lg">
                  <p class="text-[10px] font-black text-[#8D6E63] uppercase mb-1">إجمالي المعتمرين</p>
                  <h4 class="text-3xl font-black text-[#3E2723]">{{ stats.total }}</h4>
              </Card>
              <Card class="bg-white/40 border-[#E6D2B5]/40 rounded-[2rem] p-6 shadow-lg border-r-4 border-green-500">
                  <p class="text-[10px] font-black text-[#8D6E63] uppercase mb-1">وصلوا</p>
                  <h4 class="text-3xl font-black text-[#3E2723]">{{ stats.arrived }}</h4>
              </Card>
              <Card class="bg-white/40 border-[#E6D2B5]/40 rounded-[2rem] p-6 shadow-lg border-r-4 border-blue-500">
                  <p class="text-[10px] font-black text-[#8D6E63] uppercase mb-1">غادروا</p>
                  <h4 class="text-3xl font-black text-[#3E2723]">{{ stats.departed }}</h4>
              </Card>
              <Card class="bg-white/40 border-[#E6D2B5]/40 rounded-[2rem] p-6 shadow-lg border-r-4 border-red-500">
                  <p class="text-[10px] font-black text-[#8D6E63] uppercase mb-1">غياب</p>
                  <h4 class="text-3xl font-black text-[#3E2723]">{{ stats.absent }}</h4>
              </Card>
          </div>

          <Card class="bg-white/60 border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl p-8">
              <div class="flex justify-between items-center mb-6">
                  <h3 class="text-xl font-black text-[#3E2723]">نسبة الإنجاز الميداني</h3>
                  <span class="text-2xl font-black text-[#3E2723]">{{ stats.total > 0 ? Math.round((stats.arrived / stats.total) * 100) : 0 }}%</span>
              </div>
              <div class="h-4 w-full bg-[#E6D2B5]/20 rounded-full overflow-hidden">
                  <div class="h-full bg-green-500 transition-all duration-1000" :style="{ width: (stats.total > 0 ? (stats.arrived / stats.total * 100) : 0) + '%' }"></div>
              </div>
          </Card>
      </TabsContent>
    </Tabs>

    <!-- ACTION DIALOG (NOTES & ATTENDANCE) -->
    <Dialog v-model:open="isNoteDialogOpen">
      <DialogContent class="max-w-md bg-[#FDFCF5] rounded-[2rem] p-0 overflow-hidden text-right" dir="rtl">
        <div class="bg-[#3E2723] p-6 text-white text-xl font-black">
            {{ selectedCategory === 'NOTE' ? 'تسجيل ملاحظة' : 'تسجيل حضور عام' }}
        </div>
        <div class="p-8 space-y-6">
            <div class="space-y-2">
                <Label class="font-black text-xs">اختيار المعتمر</Label>
                <Select v-model="selectedPilgrimId">
                    <SelectTrigger class="h-12 rounded-xl bg-white border-[#E6D2B5]">
                        <SelectValue placeholder="اختر المعتمر..." />
                    </SelectTrigger>
                    <SelectContent class="bg-white" dir="rtl">
                        <SelectItem v-for="p in myPilgrims" :key="p.id" :value="p.id.toString()">
                            {{ p.name }}
                        </SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div v-if="selectedCategory === 'ATTENDANCE'" class="space-y-2">
                <Label class="font-black text-xs">نوع الإجراء</Label>
                <div class="grid grid-cols-3 gap-2">
                    <Button @click="attendanceStatus = 'ARRIVAL'" :variant="attendanceStatus === 'ARRIVAL' ? 'default' : 'outline'" class="h-10 text-xs font-bold" :class="attendanceStatus === 'ARRIVAL' ? 'bg-green-600' : ''">وصل</Button>
                    <Button @click="attendanceStatus = 'DEPARTURE'" :variant="attendanceStatus === 'DEPARTURE' ? 'default' : 'outline'" class="h-10 text-xs font-bold" :class="attendanceStatus === 'DEPARTURE' ? 'bg-blue-600' : ''">غادر</Button>
                    <Button @click="attendanceStatus = 'ABSENT'" :variant="attendanceStatus === 'ABSENT' ? 'default' : 'outline'" class="h-10 text-xs font-bold" :class="attendanceStatus === 'ABSENT' ? 'bg-red-600' : ''">غائب</Button>
                </div>
            </div>
            <div class="space-y-2">
                <Label class="font-black text-xs">التفاصيل</Label>
                <textarea v-model="pilgrimNote" rows="3" class="w-full bg-white border border-[#E6D2B5] rounded-xl p-4 font-bold outline-none text-sm"></textarea>
            </div>
            <Button @click="submitFieldAction" :disabled="!selectedPilgrimId" class="w-full bg-[#3E2723] hover:bg-black text-[#E6D2B5] h-14 rounded-2xl font-black shadow-xl">تأكيد العملية</Button>
        </div>
      </DialogContent>
    </Dialog>

  </div>
</template>

<style scoped>
.custom-scroll::-webkit-scrollbar {
  width: 5px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 10px;
}
</style>
