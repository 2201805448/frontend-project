<script setup>
import { ref, onMounted, computed } from 'vue'
import { adService } from '@/services/adService'
import { notificationService } from '@/services/notificationService'
import { 
  Megaphone, 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  Image as ImageIcon, 
  ExternalLink,
  X,
  Eye,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  Calendar,
  Layers,
  Link as LinkIcon
} from 'lucide-vue-next'
import { getImageUrl } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'

const ads = ref([])
const loading = ref(true)
const search = ref('')

// Form State
const isFormOpen = ref(false)
const isViewOpen = ref(false)
const editingAd = ref(null)
const selectedAd = ref(null)

const form = ref({
    title: '',
    description: '',
    imageUrl: '',
    category: 'GENERAL',
    link: '',
    active: true
})

onMounted(async () => {
    loadAds()
})

async function loadAds() {
    loading.value = true
    ads.value = await adService.getAllAdsAdmin()
    loading.value = false
}

const filteredAds = computed(() => {
    const q = search.value.toLowerCase()
    return ads.value.filter(ad => 
        ad.title.toLowerCase().includes(q) || 
        ad.description.toLowerCase().includes(q)
    )
})

function openCreate() {
    editingAd.value = null
    form.value = {
        title: '',
        description: '',
        imageUrl: '',
        category: 'GENERAL',
        link: '',
        active: true
    }
    isFormOpen.value = true
}

function openEdit(ad) {
    editingAd.value = ad
    form.value = { ...ad }
    isFormOpen.value = true
}

function openView(ad) {
    selectedAd.value = ad
    isViewOpen.value = true
}

async function handleSave() {
    try {
        if (editingAd.value) {
            await adService.updateAd(editingAd.value.id, form.value)
        } else {
            await adService.createAd(form.value)
        }
        isFormOpen.value = false
        loadAds()
    } catch (error) {
        console.error('Error saving announcement:', error)
    }
}

async function confirmDelete(id) {
    if (confirm('هل أنت متأكد من حذف هذا الإعلان؟')) {
        await adService.deleteAd(id)
        loadAds()
    }
}

const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })
}

const broadcastForm = ref({
    title: '',
    message: ''
})
const isBroadcasting = ref(false)

async function handleBroadcast() {
    if (!broadcastForm.value.title || !broadcastForm.value.message) {
        alert('يرجى ملء جميع الحقول')
        return
    }

    try {
        isBroadcasting.value = true
        // This will call the backend API to broadcast FCM notification
        await notificationService.broadcastNotification({
            title: broadcastForm.value.title,
            message: broadcastForm.value.message
        })
        alert('تم إرسال الإشعار بنجاح لجميع المستخدمين')
        broadcastForm.value = { title: '', message: '' }
    } catch (error) {
        console.error('Error broadcasting notification:', error)
        alert('فشل إرسال الإشعار')
    } finally {
        isBroadcasting.value = false
    }
}

const getCategoryLabel = (cat) => {
    switch(cat) {
        case 'OFFER': return 'عرض خاص'
        case 'TRIP': return 'رحلة'
        case 'HOTEL': return 'فندق'
        default: return 'عام'
    }
}
</script>

<template>
  <div class="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-3xl font-black text-[#3E2723] flex items-center gap-3">
          <Megaphone class="h-8 w-8 text-[#D4AF37]" />
          إدارة الإعلانات والتعميمات
        </h1>
        <p class="text-[#8D6E63] font-medium">إدارة المحتوى الإعلاني والرسائل الموجهة لجميع المعتمرين</p>
      </div>

      <Button @click="openCreate" class="h-14 px-8 bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black rounded-2xl shadow-xl shadow-[#3E2723]/20 flex items-center gap-3 transition-all active:scale-95">
        <Plus class="h-6 w-6" />
        إنشاء إعلان جديد
      </Button>
    </div>

    <!-- Broadcast Notification Form -->
    <Card class="bg-[#FDFCF5]/50 border-[#E6D2B5]/30 rounded-[2.5rem] overflow-hidden">
        <CardContent class="p-8">
            <h2 class="text-xl font-black text-[#3E2723] mb-6 flex items-center gap-2">
                <Megaphone class="h-5 w-5 text-[#D4AF37]" />
                بث إشعار فوري (Push Notification)
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                <div class="space-y-2">
                    <Label class="text-xs font-black text-[#3E2723] pr-2">عنوان الإشعار</Label>
                    <Input 
                        v-model="broadcastForm.title" 
                        placeholder="عنوان الرسالة..." 
                        class="h-12 rounded-xl border-[#E6D2B5]/40 focus:ring-[#D4AF37]/20 font-bold" 
                    />
                </div>
                <div class="space-y-2 md:col-span-1">
                    <Label class="text-xs font-black text-[#3E2723] pr-2">نص الرسالة</Label>
                    <Input 
                        v-model="broadcastForm.message" 
                        placeholder="محتوى الإشعار الجذاب..." 
                        class="h-12 rounded-xl border-[#E6D2B5]/40 focus:ring-[#D4AF37]/20 font-bold" 
                    />
                </div>
                <div>
                    <Button 
                        @click="handleBroadcast" 
                        :disabled="isBroadcasting"
                        class="h-12 w-full md:w-auto px-10 bg-[#D4AF37] hover:bg-black text-white font-black rounded-xl shadow-lg transition-all active:scale-95 flex items-center gap-2"
                    >
                        <Megaphone v-if="!isBroadcasting" class="h-4 w-4" />
                        <span v-else class="animate-spin border-2 border-white border-t-transparent rounded-full h-4 w-4"></span>
                        بث الإشعار الآن
                    </Button>
                </div>
            </div>
        </CardContent>
    </Card>

    <!-- Stats & Search -->
    <div class="flex flex-col md:flex-row gap-6 items-end">
        <div class="flex-1 relative group w-full">
            <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
            <Input 
                v-model="search"
                placeholder="بحث في العناوين أو المحتوى..." 
                class="h-14 w-full pr-12 rounded-2xl border-[#E6D2B5]/40 bg-white focus:ring-[#D4AF37]/20 font-bold"
            />
        </div>
        <div class="flex gap-4">
            <Badge variant="outline" class="h-14 px-6 rounded-2xl border-[#E6D2B5] text-[#3E2723] font-black bg-white">
                الإجمالي: {{ ads.length }}
            </Badge>
        </div>
    </div>

    <!-- Management Table -->
    <div class="bg-white rounded-[2.5rem] border border-[#E6D2B5]/30 shadow-xl overflow-hidden">
        <Table>
            <TableHeader class="bg-[#FDFCF5]">
                <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
                    <TableHead class="text-right font-black text-[#3E2723] h-16 pr-8">الإعلان</TableHead>
                    <TableHead class="text-right font-black text-[#3E2723]">التصنيف</TableHead>
                    <TableHead class="text-right font-black text-[#3E2723]">التاريخ</TableHead>
                    <TableHead class="text-right font-black text-[#3E2723]">الحالة</TableHead>
                    <TableHead class="text-center font-black text-[#3E2723] pl-8">الإجراءات</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow v-for="ad in filteredAds" :key="ad.id" class="group transition-colors hover:bg-[#FDFCF5]/50 border-b border-[#E6D2B5]/10">
                    <TableCell class="pr-8 py-4">
                        <div class="flex items-center gap-4">
                             <div class="h-12 w-12 rounded-xl overflow-hidden border border-[#E6D2B5]/20 shrink-0">
                                <img :src="getImageUrl(ad.imageUrl) || 'https://via.placeholder.com/150'" class="w-full h-full object-cover" />
                             </div>
                             <div class="flex flex-col">
                                <span class="font-black text-[#3E2723]">{{ ad.title }}</span>
                                <span class="text-[10px] text-[#8D6E63] font-medium line-clamp-1 truncate max-w-[200px]">{{ ad.description }}</span>
                             </div>
                        </div>
                    </TableCell>
                    <TableCell>
                        <Badge variant="secondary" class="bg-[#3E2723]/5 text-[#3E2723] border-none font-bold">
                            {{ getCategoryLabel(ad.category) }}
                        </Badge>
                    </TableCell>
                    <TableCell>
                        <span class="text-xs text-[#8D6E63] font-bold">{{ formatDate(ad.createdAt) }}</span>
                    </TableCell>
                    <TableCell>
                        <div class="flex items-center gap-2">
                            <div :class="['h-2 w-2 rounded-full', ad.active ? 'bg-green-500' : 'bg-slate-300']"></div>
                            <span class="text-[10px] font-black" :class="ad.active ? 'text-green-600' : 'text-slate-500'">
                                {{ ad.active ? 'نشط' : 'متوقف' }}
                            </span>
                        </div>
                    </TableCell>
                    <TableCell class="pl-8">
                        <div class="flex items-center justify-center gap-2">
                             <Button @click="openView(ad)" variant="ghost" size="icon" class="h-10 w-10 text-[#C3A988] hover:text-[#3E2723] hover:bg-white rounded-xl shadow-sm border border-transparent hover:border-[#E6D2B5]/40 transition-all">
                                <Eye class="h-4 w-4" />
                             </Button>
                             <Button @click="openEdit(ad)" variant="ghost" size="icon" class="h-10 w-10 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl shadow-sm border border-transparent hover:border-blue-200 transition-all">
                                <Pencil class="h-4 w-4" />
                             </Button>
                             <Button @click="confirmDelete(ad.id)" variant="ghost" size="icon" class="h-10 w-10 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl shadow-sm border border-transparent hover:border-red-200 transition-all">
                                <Trash2 class="h-4 w-4" />
                             </Button>
                        </div>
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </div>

    <!-- Create/Edit Modal -->
    <Dialog :open="isFormOpen" @update:open="isFormOpen = $event">
        <DialogContent class="max-w-[600px] bg-white rounded-[2.5rem] p-0 overflow-hidden shadow-2xl">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#FDFCF5]/50 flex flex-row items-center justify-between">
                <DialogTitle class="text-2xl font-black text-[#3E2723]">
                    {{ editingAd ? 'تعديل الإعلان' : 'إنشاء إعلان جديد' }}
                </DialogTitle>
                <Button @click="isFormOpen = false" variant="ghost" size="icon" class="rounded-full h-10 w-10 text-slate-400">
                    <X class="h-6 w-6" />
                </Button>
            </DialogHeader>

            <div class="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scroll">
                <div class="space-y-2">
                    <Label class="text-xs font-black text-[#3E2723] pr-2">عنوان الإعلان</Label>
                    <Input v-model="form.title" placeholder="أدخل عنواناً جذاباً..." class="h-12 rounded-xl border-[#E6D2B5]/40 focus:ring-[#D4AF37]/20 font-bold" />
                </div>

                <div class="space-y-2">
                    <Label class="text-xs font-black text-[#3E2723] pr-2">المحتوى</Label>
                    <Textarea v-model="form.description" placeholder="اكتب تفاصيل الإعلان هنا..." class="min-h-[120px] rounded-xl border-[#E6D2B5]/40 focus:ring-[#D4AF37]/20 font-bold p-4" />
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="space-y-2">
                        <Label class="text-xs font-black text-[#3E2723] pr-2">التصنيف</Label>
                        <Select v-model="form.category">
                            <SelectTrigger class="h-12 rounded-xl border-[#E6D2B5]/40 font-bold">
                                <SelectValue placeholder="اختر التصنيف" />
                            </SelectTrigger>
                            <SelectContent class="rounded-xl border-[#E6D2B5]/20">
                                <SelectItem value="GENERAL">عام</SelectItem>
                                <SelectItem value="OFFER">عرض خاص</SelectItem>
                                <SelectItem value="TRIP">رحلة</SelectItem>
                                <SelectItem value="HOTEL">فندق</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div class="space-y-2">
                        <Label class="text-xs font-black text-[#3E2723] pr-2">رابط خارجي (اختياري)</Label>
                        <Input v-model="form.link" placeholder="https://..." class="h-12 rounded-xl border-[#E6D2B5]/40 font-bold" />
                    </div>
                </div>

                <div class="space-y-2">
                    <Label class="text-xs font-black text-[#3E2723] pr-2">رابط الصورة</Label>
                    <div class="flex gap-2">
                        <Input v-model="form.imageUrl" placeholder="رابط صورة الإعلان..." class="h-12 flex-1 rounded-xl border-[#E6D2B5]/40 font-bold" />
                        <div v-if="form.imageUrl" class="h-12 w-12 rounded-xl overflow-hidden border border-[#E6D2B5]/40 shrink-0">
                            <img :src="getImageUrl(form.imageUrl)" class="w-full h-full object-cover" />
                        </div>
                    </div>
                </div>
            </div>

            <DialogFooter class="p-8 bg-[#FDFCF5]/50 border-t border-[#E6D2B5]/20 gap-3">
                <Button @click="isFormOpen = false" variant="outline" class="h-12 px-8 rounded-xl border-[#E6D2B5] text-[#3E2723] font-black">إلغاء</Button>
                <Button @click="handleSave" class="h-12 px-8 bg-[#3E2723] hover:bg-black text-[#E6D2B5] font-black rounded-xl shadow-lg">حفظ التغييرات</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- View Details Modal (Small Centered) -->
    <Dialog :open="isViewOpen" @update:open="isViewOpen = $event">
        <DialogContent class="max-w-[450px] bg-white rounded-[2.5rem] p-0 overflow-hidden shadow-2xl animate-in zoom-in duration-300">
             <div class="relative h-48">
                 <img :src="getImageUrl(selectedAd?.imageUrl) || 'https://via.placeholder.com/800x400'" class="w-full h-full object-cover" />
                 <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                 <Button @click="isViewOpen = false" variant="ghost" size="icon" class="absolute left-4 top-4 rounded-full h-8 w-8 bg-black/20 text-white hover:bg-black/40">
                    <X class="h-4 w-4" />
                 </Button>
                 <Badge class="absolute bottom-4 right-8 bg-[#D4AF37] text-white border-none font-black px-4 py-1 rounded-full shadow-lg">
                    {{ getCategoryLabel(selectedAd?.category) }}
                 </Badge>
             </div>
             <div class="p-8 space-y-4">
                 <h3 class="text-2xl font-black text-[#3E2723] leading-tight text-center">{{ selectedAd?.title }}</h3>
                 <p class="text-xs text-[#8D6E63] font-bold leading-relaxed text-center">{{ selectedAd?.description }}</p>
                 
                 <Separator class="my-6 bg-[#E6D2B5]/20" />

                 <div v-if="selectedAd?.link" class="flex justify-center">
                    <Button variant="outline" class="w-full h-12 rounded-xl border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-white font-black gap-2 transition-all">
                        <ExternalLink class="h-4 w-4" />
                        زيارة الرابط المرتبط
                    </Button>
                 </div>
                 <p class="text-[10px] text-[#C3A988] font-black text-center mt-4">نُشر في: {{ formatDate(selectedAd?.createdAt) }}</p>
             </div>
        </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
.custom-scroll::-webkit-scrollbar {
  width: 4px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 10px;
}
</style>
