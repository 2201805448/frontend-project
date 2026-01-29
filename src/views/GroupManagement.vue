<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { groupService } from '@/services/groupService'
import api from '@/lib/axios'

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'

// Icons
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Info, 
  UserPlus, 
  MoreVertical,
  ChevronDown,
  X,
  Users2,
  Plane,
  UserCheck,
  ArrowRightLeft,
  UserMinus,
  UserCog,
  ShieldCheck,
  FileText,
  AlertCircle,
  Loader2,
  CheckSquare,
  XCircle,
  Clock
} from 'lucide-vue-next'

// --- SETUP & STATE ---
const authStore = useAuthStore()
const route = useRoute()
const toast = useToastStore()
const isFormLoading = ref(false)

const groups = ref([])
const searchQuery = ref('')
const isAddingGroup = ref(false)
const isEditingGroup = ref(false)
const isViewingDetails = ref(false)
const isDeletingGroup = ref(false)
const isAddingMember = ref(false)
const isTransferringMember = ref(false)
const isRemovingMember = ref(false)

const currentGroup = ref(null)
const groupToDelete = ref(null)
const memberToManage = ref(null)
const selectedPilgrimId = ref('')
const selectedTargetGroupId = ref('')

const isManagingSupervisor = ref(false)
const isRemovingSupervisor = ref(false)
const selectedSupervisorId = ref('')
const supervisors = ref([])

const availablePilgrims = ref([])
// Mock trips for dropdown -> Real trips
const tripsRegistry = ref([])

const showMembersList = ref(false)

// Force HMR Update: Refactored Safety Check
const normalizeGroupMembers = (members) => {
    if (!Array.isArray(members)) return [];
    return members.map(m => {
        if (!m) return null;

        const pilgrim = m.pilgrim || m;
        const user = pilgrim.user || pilgrim;
        
        // التعديل هنا: نبدأ بـ user_id لأن الباك إند عندك يعتمد عليه رسمياً
        const uid = user.user_id || user.id || pilgrim.user_id || m.user_id || m.id;

        return {
            id: uid, 
            user_id: uid, // هادي اللي تطلعلك undefined في الحذف
            pilgrim_id: pilgrim.pilgrim_id || pilgrim.id || m.pilgrim_id || uid,
            name: user.full_name || user.name || pilgrim.full_name || m.name || 'بدون اسم',
            // ... باقي الكود زي ما هو
            email: user.email || '',
            phone_number: user.phone || user.phone_number || '',
            passport: pilgrim.passport_number || pilgrim.passport || user.passport_number || '---',
            status: (m.status || m.member_status || 'ACTIVE').toUpperCase(),
            attendance_status: (m.latest_attendance?.status_type || m.status_type || m.attendance_status || 'PENDING').toUpperCase(),
            supervisor_note: m.latest_attendance?.supervisor_note || m.supervisor_note || '',
            gender: String(pilgrim.gender || 'MALE').toUpperCase()
        };
    }).filter(Boolean);
};

const newGroup = ref({
  name: '',
  trip_id: '',
  leader: '',
  capacity: 40,
  pilgrim_ids: []
})

const isPilgrimDropdownOpen = ref(false)
const pilgrimSearchQuery = ref('')

const filteredAvailablePilgrims = computed(() => {
    if (!pilgrimSearchQuery.value) return availablePilgrims.value
    const q = pilgrimSearchQuery.value.toLowerCase()
    return availablePilgrims.value.filter(p => 
        p.full_name?.toLowerCase().includes(q) || 
        p.passport?.toLowerCase().includes(q)
    )
})

onMounted(async () => {
    try {
        console.log('Initializing Group Management Data...');
        groups.value = await groupService.getGroups() || [];
        
        // Only Admin needs to load the full list of supervisors for assignment
        if (authStore.isAdmin) {
            const supervisorsRes = await api.get('/users?role=SUPERVISOR');
            console.log('Supervisors API Response:', supervisorsRes.data);
            const rawSup = supervisorsRes.data;
            supervisors.value = Array.isArray(rawSup) 
                ? rawSup 
                : (rawSup.users || rawSup.data || []);
        }
        
        const res = await api.get('/trips');
        console.log('Trips API Response:', res.data);
        
        const rawData = res.data;
        const tripList = Array.isArray(rawData) 
            ? rawData 
            : (rawData.trips || rawData.data || []);

        tripsRegistry.value = tripList.map(t => ({
            id: t.id || t.trip_id || t.tripId,
            name: t.name || t.trip_name || t.id || t.trip_id
        }));
        
        console.log('Processed tripsRegistry:', tripsRegistry.value);
    } catch (e) {
        console.error('Failed to initialize group management data', e);
        toast.addToast('فشل في تحميل البيانات الأساسية', 'error');
        groups.value = []
        supervisors.value = []
        tripsRegistry.value = []
    }
})

const filteredGroups = computed(() => {
    let result = groups.value || []

    // Permission Filter: Supervisors see ONLY their assigned groups
    if (authStore.isSupervisor && !authStore.isAdmin) {
        result = result.filter(g => g.supervisorId === authStore.user?.id)
    }

    // Search Filter
    if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase()
        result = result.filter(g => 
            g.name?.toLowerCase().includes(query) ||
            g.leader?.toLowerCase().includes(query) ||
            g.tripName?.toLowerCase().includes(query)
        )
    }
    
    return result
})

const fetchPilgrims = async () => {
    try {
        console.group('--- Syncing Pilgrims Logic ---');
        console.log('Fetching from /api/pilgrims and /api/users?role=PILGRIM...');
        
        // Parallel fetching based on permissions
        const promises = [api.get('/pilgrims')];
        
        // Only Admins can fetch generic users with PILGRIM role
        if (authStore.isAdmin) {
             promises.push(api.get('/users?role=PILGRIM'));
        }

        const responses = await Promise.allSettled(promises);
        const [pilgrimsRes, pilgrimUsersRes] = responses;

        const allSources = [];
        
        const processSource = (res, sourceName) => {
            if (res && res.status === 'fulfilled') {
                const rawData = res.value.data;
                const list = Array.isArray(rawData) ? rawData : (rawData.data || rawData.users || rawData.pilgrims || []);
                console.log(`Source ${sourceName} returned ${list.length} records.`);
                allSources.push(...list);
            } else if (res) {
                 console.warn(`Source ${sourceName} failed to load or was skipped.`);
            }
        };

        processSource(pilgrimsRes, '/pilgrims');
        if (authStore.isAdmin) {
            processSource(pilgrimUsersRes, '/users?role=PILGRIM');
        }

        // Deduplicate by user_id to avoid repeats
        const uniquePilgrimsMap = new Map();
        
        allSources.forEach(u => {
            const uid = u.user_id || u.id;
            
            if (uid && !uniquePilgrimsMap.has(uid)) {
                uniquePilgrimsMap.set(uid, {
                    id: uid, // Use user_id as primary id for selection
                    user_id: uid,
                    full_name: u.full_name || u.passport_name || u.name || 'بدون اسم',
                    name: u.full_name || u.passport_name || u.name || 'بدون اسم', // Compatibility fallback
                    email: u.email,
                    phone_number: u.phone_number || u.phone,
                    passport: u.passport_number || u.passport || 'N/A',
                    passport_img: u.passport_img,
                    visa_img: u.visa_img
                });
            }
        });

        availablePilgrims.value = Array.from(uniquePilgrimsMap.values());
        console.log('Final availablePilgrims (mapped to user_id):', availablePilgrims.value.length);
        console.groupEnd();
    } catch (e) {
        console.error('Critical failure in fetchPilgrims:', e);
        toast.addToast('حدث خطأ أثناء مزامنة قائمة المعتمرين', 'error');
    }
}

const openAdd = async () => {
    isEditingGroup.value = false
    newGroup.value = { name: '', trip_id: '', leader: '', capacity: 40, pilgrim_ids: [] }
    isAddingGroup.value = true
    await fetchPilgrims()
}

const handleAdd = async () => {
    console.log('handleAdd triggered.');
    console.log('Current Group Data:', newGroup.value);
    
    if (!newGroup.value.name || !newGroup.value.trip_id) {
        console.warn('Validation failed: Missing name or trip_id', { 
            name: newGroup.value.name, 
            trip_id: newGroup.value.trip_id 
        });
        toast.addToast('يرجى إكمال البيانات المطلوبة: الاسم والرحلة', 'error');
        return;
    }

    isFormLoading.value = true;
    try {
        console.log('Attempting to create group with service...');
        console.log('Raw pilgrim_ids from model:', newGroup.value.pilgrim_ids);
        
        // Ensure IDs are integers and cleaned
        const pilgrimIds = (newGroup.value.pilgrim_ids || [])
            .map(item => {
                const val = (item && typeof item === 'object') ? (item.user_id || item.id) : item;
                return parseInt(val, 10);
            })
            .filter(id => !isNaN(id));

        console.log('Cleaned Pilgrim IDs for payload:', pilgrimIds);

        if (pilgrimIds.length === 0) {
            console.warn('Validation failed: pilgrim_ids is empty after processing');
            toast.addToast('يرجى اختيار معتمر واحد على الأقل لإنشاء المجموعة', 'error');
            isFormLoading.value = false;
            return;
        }

        const payload = {
            name: newGroup.value.name,
            trip_id: parseInt(newGroup.value.trip_id, 10),
            leader: newGroup.value.leader,
            capacity: newGroup.value.capacity,
            pilgrim_ids: pilgrimIds
        };

        console.log('Final Payload:', payload);

        // استدعاء السيرفر
        const response = await groupService.createGroup(payload);
        console.log('Group created successfully:', response);
        
        toast.addToast('تم إنشاء المجموعة بنجاح', 'success');
        
        // Refresh and Close
        groups.value = await groupService.getGroups();
        isAddingGroup.value = false;
        
        // Reset form
        newGroup.value = { name: '', trip_id: '', leader: '', capacity: 40, pilgrim_ids: [] };
        
    } catch (e) {
        console.error('Failed to create group:', e);
        let errorMessage = 'فشل إنشاء المجموعة، يرجى المحاولة لاحقاً';
        if (e.response?.status === 422) {
             const vErrors = e.response.data.errors;
             if (vErrors) errorMessage = Object.values(vErrors).flat().join(' | ');
             else if (e.response.data.message?.toLowerCase().includes('pilgrim')) errorMessage = 'أحد المعتمرين المختارين يفتقد لملف تعريفي صحيح (Pilgrim Data Missing)';
        }
        toast.addToast(errorMessage, 'error');
    } finally {
        isFormLoading.value = false;
    }
};

const openEdit = async (group) => {
    console.log('Opening edit for group:', group);
    currentGroup.value = group;
    
    // Extract pilgrim IDs from different possible backend formats
    let pIds = [];
    if (Array.isArray(group.pilgrim_ids)) {
        pIds = [...group.pilgrim_ids];
    } else if (Array.isArray(group.members)) {
        pIds = group.members.map(m => m.user_id || m.id);
    } else if (Array.isArray(group.pilgrims)) {
        pIds = group.pilgrims.map(p => p.user_id || p.id);
    }

    newGroup.value = { 
        name: group.name || '',
        trip_id: group.trip_id || group.tripId || '',
        leader: group.leader || '',
        capacity: group.capacity || 40,
        pilgrim_ids: pIds.map(id => parseInt(id)).filter(id => !isNaN(id))
    };
    
    isEditingGroup.value = true;
    isAddingGroup.value = true;
    await fetchPilgrims();
}

const handleUpdate = async () => {
    if (!currentGroup.value?.id) return;
    
    // Basic Validation
    if (!newGroup.value.name || !newGroup.value.trip_id) {
        toast.addToast('يرجى التأكد من إكمال الحقول الأساسية: اسم المجموعة والرحلة', 'error');
        return;
    }

    isFormLoading.value = true;
    try {
        console.log('Preparing update payload...');
        const trip = tripsRegistry.value?.find(t => t.id === parseInt(newGroup.value.trip_id));
        
        // Final Clean up of pilgrim_ids to ensure they are unique integers
        const cleanIds = Array.from(new Set(
            (newGroup.value.pilgrim_ids || [])
            .map(id => parseInt(id))
            .filter(id => !isNaN(id))
        ));

        const payload = {
            name: newGroup.value.name.trim(),
            trip_id: parseInt(newGroup.value.trip_id),
            leader: newGroup.value.leader.trim(),
            capacity: parseInt(newGroup.value.capacity) || 40,
            pilgrim_ids: cleanIds
        };

        console.log(`Sending PUT to /api/groups/${currentGroup.value.id}`, payload);
        const response = await groupService.updateGroup(currentGroup.value.id, payload);
        
        toast.addToast('تم تحديث بيانات المجموعة والمشاركين بنجاح', 'success');
        
        // Refresh and Close
        groups.value = await groupService.getGroups();

        // If details modal is open for this group, refresh it to show new members immediately
        if (isViewingDetails.value && currentGroup.value?.id) {
            await openDetails(currentGroup.value);
        }

        isEditingGroup.value = false;
        isAddingGroup.value = false;
        
    } catch (e) {
        console.error('Group Update Failed:', e);
        
        let errorMsg = 'عذراً، حدث خطأ أثناء التحديث. يرجى مراجعة المدخلات.';
        
        // Specialized 422 Unprocessable Entity Handling
        if (e.response?.status === 422) {
            const validationErrors = e.response.data.errors;
            if (validationErrors) {
                errorMsg = Object.values(validationErrors).flat().join(' | ');
            } else {
                errorMsg = e.response.data.message || 'خطأ في صحة البيانات المرسلة';
            }
            
            // Explicit hint for missing profiles
            if (errorMsg.toLowerCase().includes('pilgrim') || errorMsg.toLowerCase().includes('profile')) {
                errorMsg = 'تنبيه: أحد المعتمرين المختارين (مثل YAZEN) لا يملك ملف تعريف معتمر في النظام.';
            }
        } else {
            errorMsg = e.response?.data?.message || e.message || errorMsg;
        }

        toast.addToast(errorMsg, 'error');
    } finally {
        isFormLoading.value = false;
    }
};



// ...

const handleRemoveSupervisor = async () => {
    try {
        // Use PUT /api/groups/{id}/unassign-supervisor as requested
        await groupService.unassignSupervisor(currentGroup.value.id)
        
        groups.value = await groupService.getGroups()
        
        // Refresh details if open
        if (currentGroup.value && isViewingDetails.value) {
             const details = await groupService.getGroupDetails(currentGroup.value.id)
             if (currentGroup.value.members) details.members = currentGroup.value.members
             currentGroup.value = details
        }

        isRemovingSupervisor.value = false
        toast.addToast('تم إلغاء إسناد المشرف بنجاح', 'success')
    } catch (e) {
        if (e.response?.status === 403) {
            toast.addToast('عذراً، هذه الصلاحية متوفرة للمدير فقط', 'error');
        } else {
            toast.addToast('فشل في إلغاء إسناد المشرف', 'error')
        }
    }
}

const openRemoveSupervisor = (group) => {
    currentGroup.value = group
    isRemovingSupervisor.value = true
}

const openManageSupervisor = (group) => {
    currentGroup.value = group
    // specific check for supervisor id
    selectedSupervisorId.value = group.supervisor?.id || group.supervisor_id || group.supervisorId || ''
    isManagingSupervisor.value = true
}

const handleAssignSupervisor = async () => {
    // 1. استخراج المعرفات مع دعم التسميات المختلفة
    const gid = currentGroup.value?.id || currentGroup.value?.group_id;
    const sid = selectedSupervisorId.value;

    // --- فحص القيم قبل الإرسال ---
    console.group("🔍 فحص إسناد المشرف");
    console.log("Group Object:", currentGroup.value);
    console.log("Extracted GID:", gid);
    console.log("Selected SID:", sid);
    console.groupEnd();

    // 2. التحقق من وجود القيم ومنع "undefined"
    if (!gid || !sid || gid === 'undefined' || sid === 'undefined') {
        toast.addToast('بيانات المجموعة أو المشرف غير مكتملة', 'error');
        console.error("❌ تم إيقاف العملية: أحد المعرفات undefined");
        return;
    }

    isFormLoading.value = true;
    try {
        // 3. إرسال الطلب
        await groupService.assignSupervisor(gid, sid);
        
        toast.addToast('تم إسناد المشرف بنجاح', 'success');
        
        // 4. تحديث البيانات
        groups.value = await groupService.getGroups();
        
        if (isViewingDetails.value && gid) {
             const details = await groupService.getGroupDetails(gid);
             if (currentGroup.value.members) {
                 details.members = currentGroup.value.members;
             }
             currentGroup.value = details;
        }
        
        isManagingSupervisor.value = false;
    } catch (e) {
        console.error("❌ API Error:", e.response?.data || e);
        toast.addToast('فشل تعيين المشرف', 'error');
    } finally {
        isFormLoading.value = false;
    }
}

const confirmDelete = (group) => {
    groupToDelete.value = group
    isDeletingGroup.value = true
}

// GroupManagement.vue -> <script setup>

const handleDelete = async () => {
    const gid = groupToDelete.value?.group_id || groupToDelete.value?.id;
    const uid = memberToManage.value?.user_id || memberToManage.value?.id;

    if (!gid) return;

    try {
        isFormLoading.value = true;
        
        // Call the service
        await groupService.deleteGroup(gid, uid);
        
        // Show success notification
        const msg = uid ? 'Member removed successfully' : 'Group deleted successfully';
        toast.addToast(msg, 'success');
        
        // Refresh the list to remove the item from UI
        groups.value = await groupService.getGroups();

        // Cleanup and close modal
        isDeletingGroup.value = false;
        groupToDelete.value = null;
        memberToManage.value = null;

    } catch (error) {
        toast.addToast('Delete operation failed', 'error');
    } finally {
        isFormLoading.value = false;
    }
}

const openAddMember = async () => {
    isAddingMember.value = true
    selectedPilgrimId.value = ''
    // Ensure we have the latest list of pilgrims
    await fetchPilgrims()
}

const handleAddMember = async () => {
    if (!currentGroup.value || !selectedPilgrimId.value) return
    try {
        await groupService.addMemberToGroup(currentGroup.value.id, selectedPilgrimId.value)
        toast.addToast('تم إضافة المعتمر للمجموعة', 'success')
        
        // Refresh members inside the details view
        const membersData = await groupService.getGroupPilgrims(currentGroup.value.id)
        currentGroup.value.members = normalizeGroupMembers(membersData)
        currentGroup.value.membersCount = (currentGroup.value.membersCount || 0) + 1
        
        // Refresh main list
        groups.value = await groupService.getGroups()
        
        isAddingMember.value = false
    } catch (e) {
        console.error(e)
        let msg = 'فشل إضافة المعتمر';
        if (e.response && e.response.status === 422) {
             msg = e.response.data.message || msg;
        }
        toast.addToast(msg, 'error')
    }
}

const openTransferMember = (member) => {
    memberToManage.value = member
    selectedTargetGroupId.value = ''
    isTransferringMember.value = true
}

const handleTransferMember = async () => {
    if (!currentGroup.value || !memberToManage.value || !selectedTargetGroupId.value) return
    try {
        const userId = memberToManage.value.user_id || memberToManage.value.id || memberToManage.value.pilgrim_id;
        await groupService.transferMember(currentGroup.value.id, selectedTargetGroupId.value, userId)
        
        toast.addToast('تم نقل المعتمر بنجاح', 'success')
        
        // Refresh members
        const membersData = await groupService.getGroupPilgrims(currentGroup.value.id)
        currentGroup.value.members = normalizeGroupMembers(membersData)
        
        // Refresh main list
        groups.value = await groupService.getGroups()
        
        isTransferringMember.value = false
    } catch (e) {
        console.error('Transfer failed', e)
        let msg = 'فشل نقل المعتمر';
        if (e.response?.data?.message) msg = e.response.data.message;
        toast.addToast(msg, 'error')
    }
}

const openDeleteModal = (group, member = null) => {
    console.group('--- 🗑️ فتح نافذة تأكيد الحذف ---');
    console.log('المجموعة المستهدفة:', group?.name || group?.group_id || group?.id);
    
    if (member) {
        console.log('نوع العملية: حذف عضو محدد');
        console.log('بيانات العضو:', member);
    } else {
        console.log('نوع العملية: حذف المجموعة بالكامل');
    }
    console.groupEnd();
    
    // إسناد القيم للـ refs
    groupToDelete.value = group;
    memberToManage.value = member; // سيكون null تلقائياً إذا لم يتم تمرير عضو
    
    // فتح المودال
    isDeletingGroup.value = true;
}

const openDetails = async (group) => {
    // التأكد من استخراج المعرف الصحيح
    const gid = group.id || group.group_id;
    if (!gid) return;
    
    // فتح النافذة فوراً وإظهار حالة التحميل
    isViewingDetails.value = true;
    showMembersList.value = true;
    currentGroup.value = { ...group, members: [] }; 
    
    try {
        // جلب المعتمرين من السيرفس
        const membersData = await groupService.getGroupPilgrims(gid);
        
        // جلب تفاصيل إضافية إذا لزم الأمر
        const details = await groupService.getGroupDetails(gid);
        
        if (details) {
            // معالجة البيانات وتحديث الواجهة
            details.members = normalizeGroupMembers(membersData);
            currentGroup.value = details;
        } else {
            currentGroup.value.members = normalizeGroupMembers(membersData);
        }
        
        console.log("✅ قائمة المعتمرين جاهزة:", currentGroup.value.members);
    } catch (e) {
        console.error('Error fetching group details:', e);
        toast.addToast('فشل في تحميل قائمة المعتمرين', 'error');
    }
};

const handleAttendance = async (member, status) => {
    if (!authStore.isSupervisor || authStore.isAdmin) return
    
    // Extract trip_id from current group context
    const tid = currentGroup.value?.trip_id || currentGroup.value?.tripId;
    
    if (!tid) {
        toast.addToast('عذراً، لم يتم العثور على معرف الرحلة', 'error');
        return;
    }

    try {
        // THE FIX: Use explicit pilgrim_id (primary key for the /attendance endpoint)
        const targetId = member.pilgrim_id || member.id;

        // Immediate API call (using specific Enum strings: ARRIVAL, DEPARTURE, ABSENT)
        const response = await groupService.recordAttendance(targetId, tid, status)
        
        // Update the member state immediately based on API response (Flexible mapping)
        const attendanceRecord = response.attendance || response.data?.attendance || response;
        const resultStatus = attendanceRecord.status_type || response.status_type || response.status || status;
        
        // Sync local object for persistence and UI state
        member.latest_attendance = attendanceRecord;
        member.attendance_status = String(resultStatus).toUpperCase();
        
        // Sync note as well
        if (attendanceRecord.supervisor_note !== undefined) {
             member.supervisor_note = attendanceRecord.supervisor_note || '';
        }

        toast.addToast(`تم تحديث حالة ${member.name} بنجاح`, 'success')
    } catch (e) {
        console.error('Attendance API failed:', e)
        toast.addToast('فشل تحديث الحضور: سجل المعتمر غير موجود', 'error')
    }
}

// Pilgrim Notes Management
const isManagingNotes = ref(false)
const currentPilgrimNotes = ref([])
const newNoteContent = ref('')
const selectedPilgrimForNotes = ref(null)

const openNotesDialog = async (pilgrim) => {
    selectedPilgrimForNotes.value = pilgrim
    currentPilgrimNotes.value = (await groupService.getPilgrimNotes(pilgrim.id)) || []
    newNoteContent.value = ''
    isManagingNotes.value = true
}

const saveNote = async () => {
    // Strictly Supervisor Only
    if (!authStore.isSupervisor || authStore.isAdmin) {
        toast.addToast('عذراً، إضافة الملاحظات للمشرفين فقط', 'error')
        return
    }

    if (!newNoteContent.value.trim() || !selectedPilgrimForNotes.value) return
    
    try {
        await groupService.addPilgrimNote(selectedPilgrimForNotes.value.id, newNoteContent.value, authStore.user?.full_name || 'المشرف')
        toast.addToast('تم تسجيل الملاحظة بنجاح', 'success')
        
        // Refresh notes list immediately
        currentPilgrimNotes.value = (await groupService.getPilgrimNotes(selectedPilgrimForNotes.value.id)) || []
        newNoteContent.value = ''
    } catch (e) {
        console.error('Note save failed:', e)
        toast.addToast('فشل حفظ الملاحظة', 'error')
    }
}
</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000 font-sans" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">إدارة المجموعات التفويجية</h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <Users class="h-4 w-4 text-[#D4AF37]" />
            تنظيم المعتمرين في وحدات واضحة وتتبع حالاتهم
        </p>
      </div>

      <Button 
        v-if="authStore.isAdmin || authStore.isSupervisor"
        @click="openAdd"
        class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 px-8 shadow-xl font-black text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
      >
        <Plus class="h-6 w-6" />
        إنشاء مجموعة جديدة
      </Button>
    </div>

    <!-- SEARCH & FILTERS -->
    <div class="flex flex-col md:flex-row gap-6">
        <div class="relative flex-1 group">
            <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
            <Input 
                v-model="searchQuery"
                placeholder="بحث باسم المجموعة، القائد، أو رقم الرحلة..." 
                class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-md font-bold shadow-sm"
            />
        </div>
    </div>

    <!-- GROUPS GRID -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      <Card v-for="group in (filteredGroups || [])" :key="group.id" 
            class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl overflow-hidden group hover:shadow-[0_20px_50px_rgba(62,39,35,0.1)] transition-all duration-500 flex flex-col">
        <CardHeader class="pb-2">
           <div class="flex items-center justify-between mb-4">
               <div class="h-12 w-12 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center border border-[#D4AF37]/20">
                   <Users2 class="h-6 w-6 text-[#D4AF37]" />
               </div>
               <Badge variant="outline" class="font-black text-[10px] h-7 px-3 rounded-xl border-[#E6D2B5] text-[#8D6E63]">
                   العدد: {{ group.membersCount }}/{{ group.capacity }}
               </Badge>
           </div>
           <CardTitle class="text-xl font-black text-[#3E2723] leading-none mb-1">{{ group.name }}</CardTitle>
           <CardDescription class="text-[#8D6E63] font-bold text-xs flex items-center gap-2 mt-2">
               <Plane class="h-3 w-3 text-[#C3A988]" />
               {{ group.tripName }}
           </CardDescription>
        </CardHeader>

        <CardContent class="pt-4 flex-grow space-y-4">
            <div class="flex items-center gap-3 p-3 bg-white/40 rounded-xl border border-[#E6D2B5]/20">
                <div class="bg-white/80 p-1.5 rounded-lg shadow-sm">
                    <UserCheck class="h-4 w-4 text-[#3E2723]" />
                </div>
                <div class="flex flex-col">
                    <span class="text-[9px] font-black text-[#C3A988] uppercase">المشرف المسؤول</span>
                    <span class="text-xs font-black text-[#3E2723]">{{ group.supervisor?.name || group.supervisor?.full_name || group.supervisorName || group.leader || 'لم يتم التعيين' }}</span>
                </div>
            </div>
            
            <div class="w-full bg-[#E6D2B5]/20 h-1.5 rounded-full overflow-hidden mt-2 border border-[#E6D2B5]/10">
                <div class="bg-[#D4AF37] h-full transition-all duration-1000" :style="{ width: (group.membersCount/group.capacity)*100 + '%' }"></div>
            </div>
        </CardContent>

        <CardFooter class="pt-2 pb-8 px-8 flex gap-3">
     <button 
        type="button"
        @click="openDetails(group)" 
        class="flex-1 rounded-xl h-12 border border-[#E6D2B5] text-[#3E2723] font-black text-xs hover:bg-[#E6D2B5]/20 gap-2 pointer-events-auto flex items-center justify-center transition-all"
     >
        <Info class="h-4 w-4" /> عرض القائمة
     </button>
             
             <!-- STANDALONE ASSIGNMENT BUTTON (Admin Only) -->
             <DropdownMenu v-if="authStore.isAdmin">
                <DropdownMenuTrigger as-child>
                     <Button variant="ghost" size="icon" class="h-12 w-12 rounded-xl hover:bg-[#E6D2B5]/20 text-[#3E2723]" title="إدارة الإشراف">
                         <UserCog class="h-5 w-5" :class="(group.supervisorId || group.supervisor?.id) ? 'text-[#3E2723]' : 'text-[#C3A988]'" />
                     </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="p-2 rounded-2xl border-[#E6D2B5]/40 bg-white/95 backdrop-blur-xl w-56">
                    <DropdownMenuItem @click="openManageSupervisor(group)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5">
                        <ShieldCheck class="h-4 w-4 text-[#D4AF37]" />
                        <span class="font-black">{{ (group.supervisorId || group.supervisor?.id) ? 'تعديل المشرف' : 'إسناد مشرف' }}</span>
                    </DropdownMenuItem>
                    <template v-if="group.supervisorId || group.supervisor?.id">
                         <DropdownMenuSeparator class="my-2 bg-[#E6D2B5]/20" />
                        <DropdownMenuItem @click="openRemoveSupervisor(group)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-red-50 text-red-600 font-black">
                            <UserMinus class="h-4 w-4" />
                            إلغاء الإسناد
                        </DropdownMenuItem>
                    </template>
                </DropdownMenuContent>
             </DropdownMenu>

             <!-- THREE DOTS ACTION MENU -->
             <DropdownMenu>
                <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon" class="h-12 w-12 rounded-xl hover:bg-[#E6D2B5]/20">
                        <MoreVertical class="h-5 w-5 text-[#3E2723]" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="p-2 rounded-2xl border-[#E6D2B5]/40 bg-white/95 backdrop-blur-xl pointer-events-auto">
                    <DropdownMenuItem @click="openEdit(group)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5">
                        <Edit2 class="h-4 w-4 text-[#D4AF37]" />
                        <span class="font-black">تعديل المجموعة</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator class="my-2 bg-[#E6D2B5]/20" />
                    <DropdownMenuItem v-if="authStore.isAdmin" @click="openDeleteModal(group, null)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-red-50 text-red-600 font-black">
                        <Trash2 class="h-4 w-4" />
                        إزالة المجموعة
                    </DropdownMenuItem>
                    
                    <!-- Quick Unassign in dropdown -->
                    <template v-if="authStore.isAdmin && (group.supervisorId || group.supervisor_id || group.supervisor?.id)">
                        <DropdownMenuSeparator class="my-2 bg-[#E6D2B5]/20" />
                        <DropdownMenuItem @click="openRemoveSupervisor(group)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-red-50 text-red-600 font-black">
                            <UserMinus class="h-4 w-4" />
                            <span>إزالة المشرف</span>
                        </DropdownMenuItem>
                    </template>
                </DropdownMenuContent>
             </DropdownMenu>
        </CardFooter>
      </Card>
    </div>

    <!-- EMPTY STATE -->
    <div v-if="!filteredGroups || filteredGroups.length === 0" class="py-20 text-center bg-white/40 backdrop-blur rounded-[3rem] border border-dashed border-[#E6D2B5]">
        <Users class="h-16 w-16 text-[#E6D2B5] mx-auto mb-4 opacity-50" />
        <h3 class="text-xl font-black text-[#3E2723]">لا توجد مجموعات حالياً</h3>
        <p class="text-[#8D6E63] font-bold mt-2">ابدأ بإنشاء مجموعتك الأولى لتنظيم المعتمرين وتتبع حالاتهم</p>
    </div>

    <Dialog v-model:open="isAddingGroup" @update:open="(val) => !val && (isEditingGroup = false)">
        <DialogContent class="max-w-2xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 text-right flex flex-col max-h-[85vh]">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg flex-shrink-0">
                <DialogTitle class="text-2xl font-black text-[#3E2723]">{{ isEditingGroup ? 'تعديل بيانات المجموعة' : 'إنشاء مجموعة تفويج' }}</DialogTitle>
                <DialogDescription class="font-bold text-[#8D6E63] mt-1">{{ isEditingGroup ? 'تحديث المعلومات الإدارية للمجموعة' : 'تجهيز وحدة تنظيمية جديدة للرحلة' }}</DialogDescription>
            </DialogHeader>

            <!-- SCROLLABLE BODY -->
            <div class="p-8 space-y-6 overflow-y-auto flex-grow custom-scroll max-h-[60vh]">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div class="space-y-2">
                        <Label class="font-black text-[#3E2723]">اسم المجموعة</Label>
                        <Input v-model="newGroup.name" placeholder="مثال: مجموعة الصفوة" class="h-12 rounded-xl border-[#E6D2B5]/60 font-black" />
                    </div>
                    <div class="space-y-2">
                        <Label class="font-black text-[#3E2723]">الرحلة المرتبطة</Label>
                        <select v-model="newGroup.trip_id" class="w-full h-12 bg-white border border-[#E6D2B5]/60 rounded-xl px-4 outline-none font-black shadow-none text-xs text-right">
                            <option value="" disabled>--- اختر الرحلة من القائمة ---</option>
                            <option v-for="t in (tripsRegistry || [])" :key="t.id" :value="t.id" class="font-black">{{ t.name }}</option>
                        </select>
                    </div>
                    <div class="space-y-2">
                        <Label class="font-black text-[#3E2723]">قائد المجموعة</Label>
                        <Input v-model="newGroup.leader" placeholder="اسم قائد المجموعة" class="h-12 rounded-xl border-[#E6D2B5]/60 font-black" />
                    </div>
                    <div class="space-y-2">
                        <Label class="font-black text-[#3E2723]">السعة الاستيعابية</Label>
                        <Input v-model.number="newGroup.capacity" type="number" class="h-12 rounded-xl border-[#E6D2B5]/60 font-black" />
                    </div>
                </div>

                <div class="space-y-3 relative z-[9990]">
                    <Separator class="bg-[#E6D2B5]/30 my-6" />
                    
                    <div class="flex items-center justify-between bg-[#E6D2B5]/10 p-3 rounded-xl border border-[#E6D2B5]/20">
                        <Label class="font-black text-[#3E2723] text-xs">اختيار المعتمرين للمجموعة</Label>
                        <Badge variant="outline" class="text-[9px] font-black border-[#D4AF37] text-[#3E2723] bg-white">
                            تم اختيار: {{ newGroup.pilgrim_ids?.length || 0 }}
                        </Badge>
                    </div>

                    <!-- Multi-select Dropdown Trigger -->
                    <div 
                        @click.stop="isPilgrimDropdownOpen = !isPilgrimDropdownOpen"
                        class="w-full h-12 bg-white border border-[#E6D2B5]/60 rounded-xl px-4 flex items-center justify-between cursor-pointer hover:border-[#D4AF37] transition-all relative z-[9991]"
                    >
                        <span class="text-xs font-bold text-[#8D6E63]">
                            {{ newGroup.pilgrim_ids?.length > 0 ? `تم اختيار ${newGroup.pilgrim_ids.length} معتمر` : '-- اختر المعتمرين من القائمة --' }}
                        </span>
                        <ChevronDown class="h-4 w-4 text-[#C3A988] transition-transform pointer-events-none" :class="{ 'rotate-180': isPilgrimDropdownOpen }" />
                    </div>

                    <!-- Click-outside Overlay -->
                    <div v-if="isPilgrimDropdownOpen" class="fixed inset-0 z-[9995] bg-transparent" @click.stop="isPilgrimDropdownOpen = false"></div>

                    <!-- Dropdown Content -->
                    <div v-if="isPilgrimDropdownOpen" class="absolute z-[9999] w-full mt-1 bg-white border border-[#E6D2B5]/40 rounded-2xl shadow-2xl p-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div class="relative">
                            <Search class="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C3A988]" />
                            <input 
                                v-model="pilgrimSearchQuery"
                                placeholder="ابحث بالاسم أو رقم الجواز..."
                                class="w-full h-10 pr-9 pl-4 bg-[#FDFCF5] border border-[#E6D2B5]/40 rounded-lg text-xs font-bold outline-none focus:border-[#D4AF37]/50"
                                @click.stop
                            />
                        </div>
                        
                        <div class="max-h-[250px] overflow-y-auto custom-scroll space-y-1.5 pr-1">
                            <div v-if="filteredAvailablePilgrims.length === 0" class="py-4 text-center text-[#8D6E63] font-bold text-[10px]">
                                لا توجد نتائج مطابقة
                            </div>
                            <div 
                                v-for="p in filteredAvailablePilgrims" 
                                :key="p.user_id"
                                @click.stop="() => {
                                    const id = p.user_id;
                                    const idx = newGroup.pilgrim_ids.indexOf(id);
                                    if (idx > -1) newGroup.pilgrim_ids.splice(idx, 1);
                                    else newGroup.pilgrim_ids.push(id);
                                }"
                                class="flex items-center flex-row gap-3 p-2 rounded-xl hover:bg-[#D4AF37]/5 cursor-pointer transition-colors group border border-transparent hover:border-[#E6D2B5]/30"
                            >
                                <!-- Checkbox on the right (first in RTL flex) -->
                                <div class="w-4 h-4 rounded-md border-2 border-[#E6D2B5] flex items-center justify-center transition-all group-hover:border-[#D4AF37] flex-shrink-0"
                                     :class="{ 'bg-[#3E2723] border-[#3E2723] shadow-sm': newGroup.pilgrim_ids.includes(p.user_id) }">
                                    <ShieldCheck v-if="newGroup.pilgrim_ids.includes(p.user_id)" class="h-3 w-3 text-white" />
                                </div>
                                <div class="flex flex-col text-right flex-grow">
                                    <span class="text-xs font-black text-[#3E2723] tracking-tighter leading-tight uppercase">{{ p.full_name }}</span>
                                    <span class="text-[9px] font-bold text-[#8D6E63] opacity-70">رقم الجواز: {{ p.passport }}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Selected Tags (Efficient Spacing) -->
                    <div v-if="newGroup.pilgrim_ids?.length > 0" class="flex flex-wrap gap-1 pt-1 max-h-32 overflow-y-auto custom-scroll overflow-x-hidden border-t border-[#E6D2B5]/10 mt-2">
                        <template v-for="id in newGroup.pilgrim_ids" :key="id">
                            <Badge v-if="availablePilgrims.find(p => p.user_id === id)" 
                                   variant="secondary" 
                                   class="bg-[#3E2723]/5 text-[#3E2723] border-[#3E2723]/10 px-1.5 py-0.5 rounded-lg flex items-center gap-1.5 group hover:bg-[#3E2723]/10 transition-colors">
                                <span class="text-[9px] font-black uppercase tracking-tighter">{{ availablePilgrims.find(p => p.user_id === id)?.full_name }}</span>
                                <X 
                                    class="h-3 w-3 cursor-pointer text-[#8D6E63] hover:text-red-500 transition-colors" 
                                    @click="() => {
                                        const idx = newGroup.pilgrim_ids.indexOf(id);
                                        if (idx > -1) newGroup.pilgrim_ids.splice(idx, 1);
                                    }"
                                />
                            </Badge>
                        </template>
                    </div>
                    
                    <p class="text-[10px] font-bold text-[#8D6E63]/70 px-1 pt-1">
                        * يجب اختيار معتمر واحد على الأقل لتمكين إنشاء المجموعة.
                    </p>
                </div>
            </div>

            <!-- ACTION FOOTER (FIXED AT BOTTOM) -->
            <DialogFooter class="p-6 border-t border-[#E6D2B5]/30 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.05)] flex-shrink-0 flex gap-4 justify-center relative z-10">
                <Button variant="outline" :disabled="isFormLoading" @click="isAddingGroup = false; isEditingGroup = false" class="flex-1 rounded-2xl h-14 font-black border-[#E6D2B5] text-[#8D6E63] hover:bg-[#E6D2B5]/10 transition-all">
                    إلغاء التراجع
                </Button>
                <Button :disabled="isFormLoading" @click="isEditingGroup ? handleUpdate() : handleAdd()" class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-14 font-black shadow-xl transition-all active:scale-95">
                    <template v-if="isFormLoading">
                        <Loader2 class="h-4 w-4 animate-spin ml-2" />
                        جاري الحفظ...
                    </template>
                    <template v-else>
                        {{ isEditingGroup ? 'حفظ البيانات الجديدة' : 'تأكيد إنشاء المجموعة' }}
                    </template>
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- DIALOG: DETAILS & MEMBERS -->
    <Dialog v-model:open="isViewingDetails">
        <DialogContent class="max-w-4xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl p-0 overflow-hidden text-right flex flex-col max-h-[85vh]">
            <DialogHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/40 flex-shrink-0">
                <div v-if="currentGroup" class="flex items-center justify-between">
                    <div>
                        <DialogTitle class="text-3xl font-black text-[#3E2723]">{{ currentGroup?.name }}</DialogTitle>
                        <DialogDescription class="font-bold text-[#8D6E63] mt-1">{{ currentGroup?.tripName }}</DialogDescription>
                    </div>
                    <div class="flex items-center gap-3">
                         <Button v-if="authStore.isAdmin || authStore.isSupervisor" @click="openAddMember" class="bg-[#3E2723] text-[#E6D2B5] h-10 px-4 rounded-xl font-black text-xs hover:bg-black gap-2 shadow-md">
                            <UserPlus class="h-4 w-4" /> إضافة معتمر
                         </Button>
                         <Badge variant="outline" class="h-10 px-5 rounded-2xl border-[#D4AF37]/30 text-[#3E2723] font-black bg-[#D4AF37]/5">
                            قائمة المعتمرين المعتمدة
                         </Badge>
                    </div>
                </div>
            </DialogHeader>

            <div v-if="currentGroup" class="p-10 flex-grow overflow-y-auto custom-scroll space-y-10">
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div class="p-4 bg-white/40 rounded-2xl border border-[#E6D2B5]/10 shadow-sm">
                        <p class="text-[9px] font-black text-[#C3A988] uppercase mb-1">العدد الحالي</p>
                        <p class="text-xl font-black text-[#3E2723]">{{ currentGroup?.membersCount }}</p>
                    </div>
                    <div class="p-4 bg-white/40 rounded-2xl border border-[#E6D2B5]/10 shadow-sm">
                        <p class="text-[9px] font-black text-[#C3A988] uppercase mb-1">السعة الكلية</p>
                        <p class="text-xl font-black text-[#3E2723]">{{ currentGroup?.capacity }}</p>
                    </div>
                    <div class="p-4 bg-white/40 rounded-2xl border border-[#E6D2B5]/10 shadow-sm">
                        <p class="text-[9px] font-black text-[#C3A988] uppercase mb-1">قائد المجموعة</p>
                        <p class="text-xs font-black text-[#3E2723] truncate">{{ currentGroup?.leader || '---' }}</p>
                    </div>
                    <div class="p-4 bg-[#3E2723]/5 rounded-2xl border border-[#3E2723]/10 shadow-sm flex flex-col justify-between">
                        <div>
                            <p class="text-[9px] font-black text-[#8D6E63] uppercase mb-1">المشرف المسؤول</p>
                            <p class="text-xs font-black text-[#3E2723] truncate">{{ currentGroup?.supervisor?.name || currentGroup?.supervisor?.full_name || 'غير معين' }}</p>
                        </div>
                        <div v-if="authStore.isAdmin" class="flex gap-1 mt-2">
                             <Button @click="openManageSupervisor(currentGroup)" variant="ghost" size="icon" class="h-6 w-6 rounded-lg hover:bg-[#D4AF37]/20 text-[#D4AF37]" title="تغيير المشرف">
                                 <ShieldCheck class="h-3 w-3" />
                             </Button>
                             <Button v-if="currentGroup?.supervisorId || currentGroup?.supervisor?.id" @click="openRemoveSupervisor(currentGroup)" variant="ghost" size="icon" class="h-6 w-6 rounded-lg hover:bg-red-50 text-red-500" title="إلغاء الإسناد">
                                 <UserMinus class="h-3 w-3" />
                             </Button>
                        </div>
                    </div>
                    <div class="p-4 bg-[#D4AF37]/5 rounded-2xl border border-[#D4AF37]/10 shadow-sm">
                        <p class="text-[9px] font-black text-[#D4AF37] uppercase mb-1">نسبة الإشغال</p>
                        <p class="text-xl font-black text-[#3E2723]">{{ Math.round(((currentGroup?.membersCount || 0) / (currentGroup?.capacity || 1)) * 100) }}%</p>
                    </div>
                </div>

                <div class="space-y-6">
                    <div class="flex items-center justify-between px-2">
                        <h3 class="text-xl font-black text-[#3E2723] flex items-center gap-2">
                            <Users2 class="h-6 w-6 text-[#D4AF37]" />
                            سجل المعتمرين
                        </h3>
                        <Button 
                            variant="outline" 
                            @click="showMembersList = !showMembersList" 
                            class="rounded-xl border-[#E6D2B5] text-[#3E2723] font-black text-xs h-10 px-6 hover:bg-[#D4AF37]/5 transition-all gap-2"
                        >
                            {{ showMembersList ? 'إخفاء الدفعة' : 'عرض المعتمرين' }}
                            <ChevronDown class="h-4 w-4 transition-transform" :class="{ 'rotate-180': showMembersList }" />
                        </Button>
                    </div>

                    <div v-if="showMembersList" class="animate-in fade-in slide-in-from-top-4 duration-500">
                        <div class="border border-[#E6D2B5]/20 rounded-[2rem] overflow-hidden bg-white/40 backdrop-blur-sm shadow-inner">
                            <div class="max-h-[350px] overflow-y-auto custom-scroll">
                                <Table>
                            <TableHeader class="bg-[#3E2723]/5">
                                <TableRow class="hover:bg-transparent">
                                    <TableHead class="text-right py-4 font-black">الاسم</TableHead>
                                    <TableHead class="text-right font-black">رقم الجواز</TableHead>
                                    <TableHead class="text-right font-black">الجنس</TableHead>
                                    <TableHead class="text-center font-black">المرفقات</TableHead>
                                    <TableHead class="text-center font-black">الحالة</TableHead>
                                    <TableHead class="text-center font-black w-[140px]">الإجراءات</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow v-for="member in (currentGroup?.members || [])" :key="member.id" class="border-[#E6D2B5]/10 hover:bg-[#E6D2B5]/5">
                                    <TableCell class="font-black text-[#3E2723] py-4 text-xs">{{ member.name }}</TableCell>
                                    <TableCell class="text-[10px] font-bold text-[#8D6E63] uppercase tabular-nums tracking-widest">{{ member.passport }}</TableCell>
                                    <TableCell class="text-xs font-bold text-[#8D6E63]">{{ member.gender === 'MALE' ? 'ذكر' : 'أنثى' }}</TableCell>
                                    <TableCell class="text-center">
                                        <div class="flex justify-center gap-2">
                                            <a v-if="member.passport_img" :href="member.passport_img" target="_blank" class="h-6 w-6 rounded bg-[#E6D2B5]/20 flex items-center justify-center border border-[#E6D2B5]/50 hover:bg-[#D4AF37] hover:text-white transition-colors" title="صورة الجواز">
                                                <FileText class="h-3 w-3" />
                                            </a>
                                            <a v-if="member.visa_img" :href="member.visa_img" target="_blank" class="h-6 w-6 rounded bg-[#E6D2B5]/20 flex items-center justify-center border border-[#E6D2B5]/50 hover:bg-[#D4AF37] hover:text-white transition-colors" title="صورة التأشيرة">
                                                <ShieldCheck class="h-3 w-3" />
                                            </a>
                                            <span v-if="!member.passport_img && !member.visa_img" class="text-[9px] text-gray-300 font-bold">-</span>
                                        </div>
                                    </TableCell>
                                    <TableCell class="text-center">
                                        <Badge :variant="member.status === 'ON_BOARD' ? 'success' : 'outline'" class="h-6 px-3 rounded-lg text-[9px] font-black">
                                            {{ member.status === 'ON_BOARD' ? 'متواجد' : 'قيد الانتظار' }}
                                        </Badge>
                                    </TableCell>
                                    <TableCell class="text-center pl-6">
                                             <!-- Attendance: STRICTLY SUPERVISOR (No Admin) -->
                                             <template v-if="authStore.isSupervisor && !authStore.isAdmin">
                                                 <div class="flex items-center justify-center gap-1">
                                                     <!-- Arrival -->
                                                     <Button 
                                                         @click="handleAttendance(member, 'ARRIVAL')" 
                                                         variant="ghost" 
                                                         size="icon" 
                                                         class="h-7 w-7 rounded-lg transition-all"
                                                         :class="member.attendance_status === 'ARRIVAL' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'text-[#8D6E63] hover:bg-[#E6D2B5]/20'"
                                                         title="وصول"
                                                     >
                                                         <CheckSquare class="h-4 w-4" />
                                                     </Button>
                                                     <!-- Departure -->
                                                     <Button 
                                                         @click="handleAttendance(member, 'DEPARTURE')" 
                                                         variant="ghost" 
                                                         size="icon" 
                                                         class="h-7 w-7 rounded-lg transition-all"
                                                         :class="member.attendance_status === 'DEPARTURE' ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : 'text-[#8D6E63] hover:bg-[#E6D2B5]/20'"
                                                         title="مغادرة"
                                                     >
                                                         <Clock class="h-4 w-4" />
                                                     </Button>
                                                     <!-- Absent -->
                                                     <Button 
                                                         @click="handleAttendance(member, 'ABSENT')" 
                                                         variant="ghost" 
                                                         size="icon" 
                                                         class="h-7 w-7 rounded-lg transition-all"
                                                         :class="member.attendance_status === 'ABSENT' ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'text-[#8D6E63] hover:bg-[#E6D2B5]/20'"
                                                         title="غائب"
                                                     >
                                                         <XCircle class="h-4 w-4" />
                                                     </Button>
                                                 </div>
                                             </template>

                                            <!-- Transfer: Admin & Supervisor -->
                                            <template v-if="authStore.isAdmin || authStore.isSupervisor">
                                                <Button @click="openTransferMember(member)" variant="ghost" size="icon" class="h-8 w-8 rounded-lg text-[#3E2723] hover:bg-[#E6D2B5]/30" title="نقل إلى مجموعة أخرى">
                                                    <ArrowRightLeft class="h-4 w-4" />
                                                </Button>
                                            </template>
                                            
                                            <!-- Remove: STRICTLY ADMIN ONLY -->
                                            <template v-if="authStore.isAdmin">
                                                 <Button @click="openDeleteModal(currentGroup, member)" variant="ghost" size="icon" class="h-8 w-8 rounded-lg text-red-500 hover:bg-red-50" title="إزالة من المجموعة">
                                                    <Trash2 class="h-4 w-4" />
                                                </Button>
                                            </template>
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- ADD MEMBER DIALOG -->
             <Dialog v-model:open="isAddingMember">
                <DialogContent class="max-w-sm bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-6 text-right">
                    <DialogHeader class="mb-4">
                        <DialogTitle class="font-black text-[#3E2723]">إضافة معتمر للمجموعة</DialogTitle>
                    </DialogHeader>
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723]">اختر المعتمر</Label>
                        <select v-model="selectedPilgrimId" class="w-full h-12 bg-white border border-[#E6D2B5]/60 rounded-xl px-4 outline-none font-bold text-xs">
                             <option value="" disabled>--- قائمة الانتظار ---</option>
                             <option v-for="p in (availablePilgrims || [])" :key="p.id" :value="p.id">{{ p.name }} ({{ p.passport }})</option>
                        </select>
                    </div>
                    <DialogFooter class="mt-6 gap-2 justify-center">
                         <Button variant="outline" @click="isAddingMember = false" class="flex-1 rounded-xl font-black border-[#E6D2B5] text-[#8D6E63]">إلغاء</Button>
                         <Button @click="handleAddMember" :disabled="!selectedPilgrimId" class="flex-1 bg-[#3E2723] text-[#E6D2B5] rounded-xl font-black">إضافة</Button>
                    </DialogFooter>
                </DialogContent>
             </Dialog>

             <!-- TRANSFER MEMBER DIALOG -->
             <Dialog v-model:open="isTransferringMember">
                <DialogContent class="max-w-sm bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-6 text-right">
                    <DialogHeader class="mb-4">
                        <DialogTitle class="font-black text-[#3E2723]">نقل المعتمر</DialogTitle>
                        <DialogDescription class="font-bold text-[#8D6E63] text-xs">نقل {{ memberToManage?.name }} إلى مجموعة أخرى</DialogDescription>
                    </DialogHeader>
                    <div class="space-y-3">
                        <Label class="font-black text-[#3E2723]">المجموعة المستهدفة</Label>
                        <select v-model="selectedTargetGroupId" class="w-full h-12 bg-white border border-[#E6D2B5]/60 rounded-xl px-4 outline-none font-bold text-xs">
                             <option value="" disabled>--- اختر المجموعة ---</option>
                             <option v-for="g in (groups || []).filter(x => x.id !== currentGroup?.id)" :key="g.id" :value="g.id">{{ g.name }}</option>
                        </select>
                    </div>
                    <DialogFooter class="mt-6 gap-2 justify-center">
                         <Button variant="outline" @click="isTransferringMember = false" class="flex-1 rounded-xl font-black border-[#E6D2B5] text-[#8D6E63]">إلغاء</Button>
                         <Button @click="handleTransferMember" :disabled="!selectedTargetGroupId" class="flex-1 bg-[#D4AF37] text-white rounded-xl font-black">نقل</Button>
                    </DialogFooter>
                </DialogContent>
             </Dialog>



            <DialogFooter class="p-8 border-t border-[#E6D2B5]/10 bg-white/40 flex-shrink-0">
                <Button @click="isViewingDetails = false" class="min-w-[150px] h-12 bg-[#3E2723] text-[#E6D2B5] rounded-xl font-black shadow-lg mx-auto">إغلاق التفاصيل</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- DELETE CONFIRMATION -->
    <AlertDialog v-model:open="isDeletingGroup">
        <AlertDialogContent class="max-w-[350px] bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2rem] shadow-2xl p-0 overflow-hidden text-right border-none animate-in zoom-in duration-300 font-sans">
            <div class="p-8">
                <div class="mx-auto h-16 w-16 bg-red-50 rounded-full flex items-center justify-center mb-6 border border-red-100">
                    <Trash2 class="h-8 w-8 text-red-500" />
                </div>
                <AlertDialogHeader class="flex flex-col items-center text-center">
                    <AlertDialogTitle class="text-xl font-black text-[#3E2723] text-center w-full">
                        {{ memberToManage ? 'إزالة من المجموعة' : 'حذف المجموعة' }}
                    </AlertDialogTitle>
                    <AlertDialogDescription class="text-center font-bold text-[#8D6E63] mt-4 leading-relaxed text-[11px]">
                        هل أنت متأكد من {{ memberToManage ? `إزالة ${memberToManage.name}` : `حذف ${groupToDelete?.name}` }}؟ 
                        <br />
                        لا يمكن التراجع عن هذا الإجراء.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div class="flex gap-3 mt-8 justify-center flex-row-reverse w-full">
                    <AlertDialogAction @click="handleDelete" class="flex-1 h-11 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black shadow-md text-xs transition-all">تأكيد</AlertDialogAction>
                    <AlertDialogCancel @click="isDeletingGroup = false" class="flex-1 h-11 bg-white border-[#E6D2B5]/60 text-[#8D6E63] rounded-xl font-black text-xs">تراجع</AlertDialogCancel>
                </div>
            </div>
        </AlertDialogContent>
    </AlertDialog>

    <!-- ASSIGN SUPERVISOR DIALOG -->
    <Dialog v-model:open="isManagingSupervisor">
        <DialogContent v-if="currentGroup" class="max-w-md bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-6 text-right z-[100] pointer-events-auto">
            <DialogHeader class="mb-4">
                <DialogTitle class="font-black text-[#3E2723]">إسناد مشرف للمجموعة</DialogTitle>
                <DialogDescription class="font-bold text-[#8D6E63] text-xs">تعيين مسؤول إداري للمجموعة لمتابعة شؤون المعتمرين</DialogDescription>
            </DialogHeader>
            <div class="space-y-3">
                <Label class="font-black text-[#3E2723]">اختر المشرف</Label>
                <select 
                    v-model="selectedSupervisorId" 
                    @change="(e) => {
                        console.log('Supervisor Selected:', selectedSupervisorId);
                    }"
                    class="w-full h-12 bg-white border-2 border-[#E6D2B5]/60 rounded-xl px-4 outline-none font-bold text-xs focus:border-[#D4AF37] shadow-sm transition-all" 
                    dir="rtl"
                >
                        <option value="" disabled>--- قائمة المشرفين المتاحين ---</option>
                        <option v-for="s in (Array.isArray(supervisors) ? supervisors.filter(i => i) : [])" :key="s.user_id || s.id" :value="s.user_id || s.id">{{ s.name || s.full_name }} ({{ s.role || 'مشرف' }})</option>
                </select>
            </div>
            <DialogFooter class="mt-8 gap-3 flex justify-center">
                    <Button 
                        variant="outline" 
                        @click="isManagingSupervisor = false" 
                        class="flex-1 rounded-2xl h-14 font-black border-[#E6D2B5] text-[#8D6E63] hover:bg-[#E6D2B5]/10"
                    >
                        إلغاء
                    </Button>
                    <button 
                        type="button"
                        @click="handleAssignSupervisor" 
                        :disabled="isFormLoading || (!selectedSupervisorId && selectedSupervisorId !== 0)" 
                        class="flex-1 bg-[#3E2723] hover:bg-black text-[#E6D2B5] disabled:bg-[#E6D2B5]/30 disabled:text-[#8D6E63] disabled:cursor-not-allowed rounded-2xl h-14 font-black shadow-xl transition-all duration-300 hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
                    >
                        <template v-if="isFormLoading">
                            <Loader2 class="h-5 w-5 animate-spin" />
                            جاري الحفظ...
                        </template>
                        <template v-else>
                            <ShieldCheck class="h-5 w-5" />
                            حفظ الإسناد
                        </template>
                    </button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- CANCEL SUPERVISOR CONFIRMATION -->
    <AlertDialog v-model:open="isRemovingSupervisor">
        <AlertDialogContent class="max-w-[350px] bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2rem] shadow-2xl p-8 text-center border-none overflow-hidden animate-in zoom-in duration-300">
            <div class="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center border border-red-100 mx-auto mb-4">
                <UserMinus class="h-6 w-6 text-red-500" />
            </div>
            <AlertDialogHeader class="space-y-2">
                <AlertDialogTitle class="text-lg font-black text-[#3E2723] text-center">إلغاء إسناد مشرف</AlertDialogTitle>
                <AlertDialogDescription class="text-center font-bold text-[#8D6E63] text-[11px] leading-relaxed">
                    هل أنت متأكد من إلغاء تكليف هذا المشرف؟
                </AlertDialogDescription>
            </AlertDialogHeader>
            <div class="flex gap-3 mt-6 justify-center flex-row-reverse w-full">
                <AlertDialogAction @click="handleRemoveSupervisor" class="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl h-10 px-4 font-black shadow-md text-xs">تأكيد الإلغاء</AlertDialogAction>
                <AlertDialogCancel @click="isRemovingSupervisor = false" class="flex-1 rounded-xl h-10 px-4 font-black border-[#E6D2B5]/60 text-[#8D6E63] text-xs hover:bg-[#E6D2B5]/10">تراجع</AlertDialogCancel>
            </div>
        </AlertDialogContent>
    </AlertDialog>

    <!-- NOTES DIALOG -->
    <Dialog v-model:open="isManagingNotes">
        <DialogContent class="max-w-lg bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right flex flex-col max-h-[85vh]">
            <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg">
                <DialogTitle class="text-xl font-black text-[#3E2723] flex items-center gap-2">
                    <FileText class="h-5 w-5 text-[#D4AF37]" />
                    سجل ملاحظات المعتمر
                </DialogTitle>
                <DialogDescription class="font-bold text-[#8D6E63] mt-1">{{ selectedPilgrimForNotes?.name }} - {{ selectedPilgrimForNotes?.passport }}</DialogDescription>
            </DialogHeader>

            <div class="p-8 flex-grow overflow-y-auto custom-scroll space-y-6">
                <!-- Add Note: STRICTLY SUPERVISOR (No Admin) -->
                <div v-if="authStore.isSupervisor && !authStore.isAdmin" class="space-y-3">
                    <Label class="font-black text-[#3E2723] text-xs">إضافة ملاحظة جديدة</Label>
                    <textarea 
                        v-model="newNoteContent" 
                        class="w-full bg-white border border-[#E6D2B5]/60 rounded-xl p-4 font-bold text-xs outline-none focus:ring-2 focus:ring-[#D4AF37]/20 min-h-[100px]"
                        placeholder="اكتب ملاحظاتك هنا (سلوكية، صحية، تنظيمية)..."
                    ></textarea>
                    <Button @click="saveNote" :disabled="!newNoteContent.trim()" class="w-full bg-[#3E2723] text-[#E6D2B5] rounded-xl font-black shadow-md h-10 text-xs text-sans">حفظ الملاحظة</Button>
                </div>
                
                <!-- Read-only Mode Indicator for Admin -->
                <div v-else-if="authStore.isAdmin" class="bg-[#E6D2B5]/10 p-4 rounded-xl border border-[#E6D2B5]/30 text-center">
                    <p class="text-[10px] font-black text-[#8D6E63]">وضع الاستعراض فقط (المدير)</p>
                </div>

                <div class="relative py-2">
                    <div class="absolute inset-0 flex items-center"><span class="w-full border-t border-[#E6D2B5]/30"></span></div>
                    <div class="relative flex justify-center text-xs uppercase"><span class="bg-[#FDFCF5] px-2 text-[#C3A988] font-black">السجل السابق</span></div>
                </div>

                <!-- Notes List -->
                <div class="space-y-4">
                    <div v-for="note in (currentPilgrimNotes || [])" :key="note.id" class="p-4 bg-white/60 rounded-2xl border border-[#E6D2B5]/20">
                        <div class="flex justify-between items-start mb-2">
                            <span class="text-[10px] font-black text-[#D4AF37] bg-[#D4AF37]/10 px-2 py-0.5 rounded-lg">{{ note.type }}</span>
                            <span class="text-[10px] text-[#C3A988] font-mono">{{ new Date(note.timestamp).toLocaleDateString() }}</span>
                        </div>
                        <p class="text-xs font-bold text-[#3E2723] leading-relaxed">{{ note.content }}</p>
                        <p class="text-[9px] text-[#8D6E63] mt-2 font-black text-left">-- {{ note.author }}</p>
                    </div>
                    <div v-if="currentPilgrimNotes.length === 0" class="text-center py-6 text-[#C3A988] italic text-xs">
                        لا توجد ملاحظات مسجلة
                    </div>
                </div>
            </div>
            
            <DialogFooter class="p-4 border-t border-[#E6D2B5]/10 bg-white/40">
                <Button variant="outline" @click="isManagingNotes = false" class="w-full rounded-xl font-black border-[#E6D2B5]/60 text-[#8D6E63]">إغلاق السجل</Button>
            </DialogFooter>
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
  border-radius: 12px;
}
.custom-scroll::-webkit-scrollbar-thumb:hover {
  background: #C3A988;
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
