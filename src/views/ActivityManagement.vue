<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useActivitiesStore } from '@/stores/activities'
const authStore = useAuthStore()
const activitiesStore = useActivitiesStore()

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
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
  Activity, MapPin, Clock, Plus, Search, Edit2, Trash2,
  Calendar, Info, AlertTriangle, Settings, History,
  Globe, Landmark, BookOpen
} from 'lucide-vue-next'

const activities = computed(() => activitiesStore.activities)
const searchQuery = ref('')
const isEditing = ref(false)
const isDeleting = ref(false)
const dialogMode = ref('ADD')
const errorMessage = ref('')
const currentActivity = ref(null)
const activityToDelete = ref(null)

onMounted(async () => {
    await activitiesStore.fetchActivities()
})

const filteredActivities = computed(() => {
    return activities.value.filter(a => 
        a.title.includes(searchQuery.value) || 
        a.location.includes(searchQuery.value) ||
        a.description.includes(searchQuery.value)
    )
})


const openAdd = () => {
    errorMessage.value = ''
    dialogMode.value = 'ADD'
    currentActivity.value = {
        title: '',
        type: 'RELIGIOUS',
        duration: '',
        location: '',
        description: ''
    }
    isEditing.value = true
}

const openEdit = (activity) => {
    errorMessage.value = ''
    dialogMode.value = 'EDIT'
    currentActivity.value = { ...activity }
    isEditing.value = true
}

const confirmDelete = (activity) => {
    activityToDelete.value = activity
    isDeleting.value = true
}

const saveActivity = async () => {
    try {
        if (dialogMode.value === 'ADD') {
            await activitiesStore.addActivity(currentActivity.value)
        } else {
            await activitiesStore.updateActivity(currentActivity.value.id, currentActivity.value)
        }
        isEditing.value = false
    } catch (e) {
        errorMessage.value = e.message || 'حدث خطأ أثناء حفظ النشاط'
    }
}

const deleteActivity = async () => {
    try {
        await activitiesStore.deleteActivity(activityToDelete.value.id)
        isDeleting.value = false
    } catch (e) {
        errorMessage.value = e.message || 'حدث خطأ أثناء حذف النشاط'
    }
}



const handleStatusUpdate = async (activity, newStatus) => {
    try {
        await activitiesStore.updateStatus(activity.id, newStatus)
    } catch (e) {
        errorMessage.value = e.message
    }
}

const getStatusBadge = (status) => {
    switch(status) {
        case 'IN_PROGRESS': return { label: 'جاري التنفيذ', class: 'bg-green-100 text-green-700' }
        case 'COMPLETED': return { label: 'مكتمل', class: 'bg-gray-100 text-gray-500' }
        default: return { label: 'في الانتظار', class: 'bg-orange-100 text-orange-700' }
    }
}

const getTypeLabel = (type) => ({
    'RELIGIOUS': { label: 'دينية', icon: Landmark, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    'HISTORICAL': { label: 'تاريخية', icon: History, color: 'bg-amber-50 text-amber-700 border-amber-100' },
    'CULTURAL': { label: 'ثقافية', icon: BookOpen, color: 'bg-blue-50 text-blue-700 border-blue-100' }
}[type] || { label: type, icon: Activity, color: 'bg-gray-50 text-gray-700 border-gray-100' })

</script>

<template>
  <div class="p-6 lg:p-12 max-w-[1700px] mx-auto space-y-10 bg-[#FDFCF5]/5 min-h-screen animate-in fade-in duration-700" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-[#E6D2B5]/30">
      <div class="space-y-4">
        <div class="flex items-center gap-2">
            <div class="h-1 w-8 bg-[#D4AF37] rounded-full"></div>
            <p class="text-[10px] font-black text-[#8D6E63] uppercase tracking-[0.3em] leading-none">Itinerary Registry</p>
        </div>
        <h2 class="text-3xl font-black text-[#3E2723] leading-none tracking-tighter">إدارة الأنشطة والمزارات</h2>
      </div>

      <div class="flex flex-wrap items-center gap-6">
        <div class="relative w-80 group">
            <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C3A988] transition-colors group-focus-within:text-[#3E2723]" />
            <Input v-model="searchQuery" placeholder="بحث في الأنشطة..." class="h-12 pr-12 rounded-2xl border border-[#E6D2B5]/40 bg-white shadow-sm focus:ring-2 focus:ring-[#D4AF37]/10 text-xs font-bold transition-all" />
        </div>

        <Button 
          v-if="authStore.isAdmin"
          @click="openAdd"
          class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-12 px-8 shadow-lg font-black text-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
        >
          <Plus class="h-4 w-4" />
          إضافة نشاط جديد
        </Button>
      </div>
    </div>

    <!-- ACTIVITIES GRID -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
      <Card v-for="a in filteredActivities" :key="a.id" class="group bg-white/60 backdrop-blur-2xl border border-[#E6D2B5]/40 rounded-[2.5rem] p-8 hover:translate-y-[-8px] transition-all duration-500 shadow-sm hover:shadow-2xl overflow-hidden relative border-b-4 border-b-[#D4AF37]/20">
        <div class="flex items-start justify-between mb-8">
            <div class="h-12 w-12 rounded-2xl bg-[#3E2723] flex items-center justify-center shadow-xl group-hover:rotate-6 transition-all">
                <component :is="getTypeLabel(a.type).icon" class="h-5 w-5 text-[#D4AF37]" />
            </div>
            <Badge :class="getTypeLabel(a.type).color" class="font-black px-4 h-8 rounded-full border text-[10px]">
                {{ getTypeLabel(a.type).label }}
            </Badge>
        </div>

        <div class="space-y-4">
            <div class="flex items-center justify-between">
                 <h3 class="text-xl font-black text-[#3E2723] leading-tight mb-2 min-h-[56px]">{{ a.title }}</h3>
                 <Badge v-if="a.status" :class="getStatusBadge(a.status).class" class="font-black rounded-lg text-[10px] whitespace-nowrap">
                    {{ getStatusBadge(a.status).label }}
                 </Badge>
            </div>
            
            <div class="flex flex-col gap-3">
                <div class="flex items-center gap-2 text-[10px] font-black text-[#8D6E63]">
                    <MapPin class="h-3.5 w-3.5 text-[#D4AF37]" /> {{ a.location }}
                </div>
                <div class="flex items-center gap-2 text-[10px] font-black text-[#8D6E63]">
                    <Clock class="h-3.5 w-3.5 text-[#D4AF37]" /> {{ a.duration }}
                </div>
            </div>
            <p class="text-[11px] text-[#8D6E63] font-bold leading-relaxed line-clamp-2 mt-4 opacity-80">
                {{ a.description }}
            </p>
        </div>

        <!-- Supervisor Actions -->
        <div v-if="authStore.isSupervisor" class="mt-6 pt-6 border-t border-[#E6D2B5]/20 flex gap-2">
            <Button 
                v-if="!a.status || a.status === 'PENDING'"
                @click="handleStatusUpdate(a, 'IN_PROGRESS')"
                class="flex-1 bg-[#3E2723] text-[#E6D2B5] hover:bg-black font-black rounded-xl h-9 text-[10px] shadow-sm"
            >
                بدء النشاط
            </Button>
            <Button 
                v-if="a.status === 'IN_PROGRESS'"
                @click="handleStatusUpdate(a, 'COMPLETED')"
                class="flex-1 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl h-9 text-[10px] shadow-sm"
            >
                إنهاء النشاط
            </Button>
            <div v-if="a.status === 'COMPLETED'" class="w-full text-center text-[10px] font-bold text-green-600 bg-green-50 py-2 rounded-xl border border-green-100">
                تم تنفيذ النشاط
            </div>
        </div>

        <!-- Admin Actions -->
        <div v-if="authStore.isAdmin" class="mt-8 flex gap-3 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-500">
            <Button @click="openEdit(a)" variant="outline" class="flex-1 rounded-2xl h-10 border-[#E6D2B5] text-[#3E2723] font-black text-[11px] hover:bg-[#FDFCF5] gap-2">
                <Edit2 class="h-3.5 w-3.5 text-[#D4AF37]" />
                تعديل
            </Button>
            
            <Button @click="confirmDelete(a)" variant="ghost" class="h-10 w-10 p-0 rounded-2xl text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                <Trash2 class="h-4 w-4" />
            </Button>
        </div>
        <!-- Guest/Details View -->
        <div v-if="!authStore.isAdmin && !authStore.isSupervisor" class="mt-8">
             <Button @click="openEdit(a)" variant="outline" class="w-full rounded-2xl h-10 border-[#E6D2B5] text-[#3E2723] font-black text-[11px] hover:bg-[#FDFCF5] gap-2">
                <Info class="h-3.5 w-3.5" />
                عرض التفاصيل
            </Button>
        </div>
      </Card>

      <!-- EMPTY STATE -->
      <div v-if="filteredActivities.length === 0" class="col-span-full py-20 text-center space-y-6">
          <div class="h-24 w-24 rounded-full bg-[#E6D2B5]/10 flex items-center justify-center mx-auto border-2 border-dashed border-[#E6D2B5]">
              <Landmark class="h-10 w-10 text-[#C3A988]" />
          </div>
          <div class="space-y-2">
              <h3 class="text-xl font-black text-[#3E2723]">لا توجد أنشطة متطابقة</h3>
              <p class="text-[#8D6E63] font-bold text-sm italic">يرجى تغيير معايير البحث أو إضافة نشاط جديد للمستودع</p>
          </div>
      </div>
    </div>

    <!-- DIALOG: ADD/EDIT -->
    <Dialog v-model:open="isEditing">
      <DialogContent class="max-w-sm bg-[#FDFCF5] border-none rounded-[2.5rem] p-0 shadow-2xl text-right overflow-hidden animate-in zoom-in duration-300">
        <div class="bg-[#3E2723] px-8 py-8 flex items-center justify-between">
            <div class="space-y-1">
                <DialogTitle class="text-xl font-black text-[#E6D2B5]">{{ dialogMode === 'ADD' ? 'تسجيل نشاط جديد' : (authStore.isAdmin ? 'تحديث النشاط' : 'تفاصيل النشاط') }}</DialogTitle>
                <DialogDescription class="text-[8px] font-bold text-[#D4AF37] uppercase tracking-widest opacity-80">Activity Integrity Protocol</DialogDescription>
            </div>
            <div class="h-10 w-10 rounded-xl bg-white/10 border border-white/5 flex items-center justify-center">
                <Landmark class="h-4 w-4 text-[#D4AF37]" />
            </div>
        </div>

        <div v-if="currentActivity" class="p-6 space-y-5">
            <div v-if="errorMessage" class="bg-red-50 p-4 rounded-xl flex items-center gap-3 text-red-800 font-bold shadow-sm text-[10px] italic">
                <AlertTriangle class="h-4 w-4" /> {{ errorMessage }}
            </div>

            <div class="space-y-1.5 px-1">
                <Label class="font-black text-[10px] text-[#8D6E63] uppercase tracking-widest block mr-1">مسمى النشاط</Label>
                <Input v-model="currentActivity.title" :disabled="!authStore.isAdmin" class="h-11 rounded-xl border-[#E6D2B5]/60 bg-white font-black px-4 shadow-none text-xs" />
            </div>

            <div class="grid grid-cols-1 gap-5">
                <div class="space-y-1.5 px-1">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase block mr-1">تصنيف النشاط</Label>
                    <select v-model="currentActivity.type" :disabled="!authStore.isAdmin" :class="!authStore.isAdmin ? 'cursor-not-allowed' : ''" class="w-full h-11 bg-white border border-[#E6D2B5]/60 rounded-xl px-4 outline-none font-black shadow-none text-xs">
                        <option value="RELIGIOUS">زيارة دينية</option>
                        <option value="HISTORICAL">معلم تاريخي</option>
                        <option value="CULTURAL">نشاط ثقافي</option>
                    </select>
                </div>
                <div class="space-y-1.5 px-1">
                    <Label class="font-black text-[10px] text-[#8D6E63] uppercase block mr-1">المدة المتوقعة</Label>
                    <Input v-model="currentActivity.duration" :disabled="!authStore.isAdmin" class="h-11 rounded-xl border-[#E6D2B5]/60 px-4 font-black shadow-none text-xs" />
                </div>
            </div>

            <div class="space-y-1.5 px-1">
                <Label class="font-black text-[10px] text-[#8D6E63] uppercase block mr-1">الموقع الجغرافي</Label>
                <Input v-model="currentActivity.location" :disabled="!authStore.isAdmin" class="h-11 rounded-xl border-[#E6D2B5]/60 px-4 font-black shadow-none text-xs" />
            </div>

            <div class="space-y-1.5 px-1">
                <Label class="font-black text-[10px] text-[#8D6E63] uppercase block mr-1">وصف تفصيلي</Label>
                <textarea v-model="currentActivity.description" :disabled="!authStore.isAdmin" :class="!authStore.isAdmin ? 'cursor-not-allowed' : ''" rows="3" class="w-full bg-white border border-[#E6D2B5]/60 rounded-2xl p-4 font-bold outline-none text-xs shadow-none"></textarea>
            </div>
        </div>

        <DialogFooter class="p-6 border-t border-[#E6D2B5]/10 bg-white/20 flex gap-3 justify-center">
            <Button variant="outline" @click="isEditing = false" class="flex-1 rounded-xl h-11 font-black border-[#E6D2B5]/60 text-[#8D6E63] text-xs">
              {{ authStore.isAdmin ? 'إلغاء' : 'إغلاق' }}
            </Button>
            <Button v-if="authStore.isAdmin" @click="saveActivity" class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-xl h-11 font-black shadow-xl transition-all text-xs">
                {{ dialogMode === 'ADD' ? 'تأكيد الإضافة' : 'حفظ التغييرات' }}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- ALERT DIALOG: DELETE -->
    <AlertDialog v-model:open="isDeleting">
      <AlertDialogContent class="bg-[#FDFCF5] rounded-[2rem] p-8 text-center border-none shadow-2xl max-w-[350px] mx-auto overflow-hidden animate-in zoom-in duration-300">
        <AlertDialogHeader class="flex flex-col items-center text-center space-y-4">
          <div class="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center border border-red-100 shadow-sm mb-2">
             <Trash2 class="h-5 w-5 text-red-500" />
          </div>
          <AlertDialogTitle class="text-xl font-black text-[#3E2723] w-full text-center">حذف هذا النشاط</AlertDialogTitle>
          <AlertDialogDescription class="font-bold text-[#8D6E63] text-[11px] leading-relaxed max-w-[280px] mx-auto text-center">
             هل أنت متأكد من مسح النشاط من السجل؟ لن تتأثر الرحلات المجدولة مسبقاً بهذا النشاط.
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div v-if="errorMessage" class="bg-red-50 p-3 rounded-xl text-red-900 text-[10px] font-bold my-4 text-center shadow-inner italic w-full">{{ errorMessage }}</div>
        
        <div class="flex gap-3 mt-8 justify-center flex-row-reverse w-full">
            <AlertDialogAction @click="deleteActivity" class="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl h-11 px-4 font-black shadow-md text-xs transition-all hover:scale-105 active:scale-95">حذف النشاط</AlertDialogAction>
            <AlertDialogCancel class="flex-1 rounded-xl h-11 px-4 font-black border-[#E6D2B5]/60 text-[#8D6E63] text-xs hover:bg-[#E6D2B5]/10">تراجع</AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>

  </div>
</template>

<style scoped>
.animate-in {
  animation-duration: 0.6s;
  animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
}
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
