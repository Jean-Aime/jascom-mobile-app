import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, Modal, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Edit3, Trash2, FileText, AlertCircle } from 'lucide-react-native';
import { useAdminCmsContent, useAdminSaveCms, useAdminDeleteCms, useAdminCategories, useAdminSaveCategory, useAdminDeleteCategory } from '@/src/hooks/useAdmin';
import type { CmsContent, Category } from '@/src/types';

type Tab = 'pages' | 'categories';

export default function AdminCmsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('pages');
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<CmsContent | null>(null);
  const [showCategoryEdit, setShowCategoryEdit] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);

  const { data: cmsContent, isLoading } = useAdminCmsContent();
  const { data: categories } = useAdminCategories();
  const saveCms = useAdminSaveCms();
  const deleteCms = useAdminDeleteCms();
  const saveCategory = useAdminSaveCategory();
  const deleteCategory = useAdminDeleteCategory();

  const handleDeleteCms = (item: CmsContent) => {
    Alert.alert('Delete Content', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteCms.mutate(item.id) },
    ]);
  };

  const handleDeleteCategory = (cat: Category) => {
    Alert.alert('Delete Category', `Delete "${cat.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteCategory.mutate(cat.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">CMS</Text>
      </View>

      <View style={styles.tabRow}>
        <Pressable onPress={() => setActiveTab('pages')} style={[styles.tab, activeTab === 'pages' && styles.tabActive]}>
          <Text variant="label" weight="medium" className={activeTab === 'pages' ? 'text-primary-600' : 'text-neutral-500'}>Pages</Text>
        </Pressable>
        <Pressable onPress={() => setActiveTab('categories')} style={[styles.tab, activeTab === 'categories' && styles.tabActive]}>
          <Text variant="label" weight="medium" className={activeTab === 'categories' ? 'text-primary-600' : 'text-neutral-500'}>Categories</Text>
        </Pressable>
      </View>

      {activeTab === 'pages' ? (
        <>
          <View style={styles.addAction}>
            <Pressable onPress={() => { setEditItem(null); setShowEdit(true); }} style={styles.addBtn}>
              <Plus size={18} color="#2563EB" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-primary-600 ml-2">Add Page</Text>
            </Pressable>
          </View>
          {isLoading ? (
            <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading...</Text></View>
          ) : cmsContent && cmsContent.length > 0 ? (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
              {cmsContent.map((item) => (
                <Card key={item.id} className="mb-3">
                  <View style={styles.row}>
                    <FileText size={18} color="#2563EB" strokeWidth={2} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text variant="label" weight="semiBold" className="text-neutral-900">{item.title}</Text>
                      <Text variant="caption" className="text-neutral-500">/{item.slug}</Text>
                      <Badge variant={item.is_published ? 'success' : 'neutral'}>{item.is_published ? 'Published' : 'Draft'}</Badge>
                    </View>
                    <Pressable onPress={() => { setEditItem(item); setShowEdit(true); }} hitSlop={8}><Edit3 size={16} color="#2563EB" strokeWidth={2} /></Pressable>
                    <Pressable onPress={() => handleDeleteCms(item)} hitSlop={8} style={{ marginLeft: 12 }}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
                  </View>
                </Card>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyWrap}>
              <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
              <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No CMS pages</Text>
            </View>
          )}
        </>
      ) : (
        <>
          <View style={styles.addAction}>
            <Pressable onPress={() => { setEditCategory(null); setShowCategoryEdit(true); }} style={styles.addBtn}>
              <Plus size={18} color="#2563EB" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-primary-600 ml-2">Add Category</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
            {(categories ?? []).map((cat) => (
              <Card key={cat.id} className="mb-3">
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900">{cat.name}</Text>
                    <Text variant="caption" className="text-neutral-500">{cat.type} · /{cat.slug}</Text>
                    <Badge variant={cat.is_active ? 'success' : 'neutral'}>{cat.is_active ? 'Active' : 'Inactive'}</Badge>
                  </View>
                  <Pressable onPress={() => { setEditCategory(cat); setShowCategoryEdit(true); }} hitSlop={8}><Edit3 size={16} color="#2563EB" strokeWidth={2} /></Pressable>
                  <Pressable onPress={() => handleDeleteCategory(cat)} hitSlop={8} style={{ marginLeft: 12 }}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
                </View>
              </Card>
            ))}
          </ScrollView>
        </>
      )}

      <CmsEditModal visible={showEdit} onClose={() => setShowEdit(false)} item={editItem} onSave={saveCms.mutateAsync} />
      <CategoryEditModal visible={showCategoryEdit} onClose={() => setShowCategoryEdit(false)} item={editCategory} onSave={saveCategory.mutateAsync} />
    </SafeAreaView>
  );
}

function CmsEditModal({ visible, onClose, item, onSave }: { visible: boolean; onClose: () => void; item: CmsContent | null; onSave: (params: { id?: string; slug: string; title: string; body: string; isPublished: boolean; sortOrder: number }) => Promise<void> }) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  useEffect(() => {
    if (item) { setSlug(item.slug); setTitle(item.title); setBody(item.body); setIsPublished(item.is_published); }
    else { setSlug(''); setTitle(''); setBody(''); setIsPublished(true); }
  }, [item, visible]);

  const handleSave = async () => {
    if (!slug.trim() || !title.trim() || !body.trim()) return;
    await onSave({ id: item?.id, slug, title, body, isPublished, sortOrder: item?.sort_order ?? 0 });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text variant="h4" weight="bold" className="text-neutral-900">{item ? 'Edit Page' : 'New Page'}</Text>
          <View style={{ height: 16 }} />
          <TextInput style={styles.input} placeholder="Slug (e.g. terms, privacy, about)" placeholderTextColor="#94A3B8" value={slug} onChangeText={setSlug} autoCapitalize="none" />
          <View style={{ height: 12 }} />
          <TextInput style={styles.input} placeholder="Title" placeholderTextColor="#94A3B8" value={title} onChangeText={setTitle} />
          <View style={{ height: 12 }} />
          <TextInput style={[styles.input, { minHeight: 120 }]} placeholder="Body content..." placeholderTextColor="#94A3B8" value={body} onChangeText={setBody} multiline textAlignVertical="top" />
          <View style={{ height: 12 }} />
          <Pressable onPress={() => setIsPublished(!isPublished)} style={styles.toggleRow}>
            <View style={[styles.checkbox, isPublished && styles.checkboxActive]}>{isPublished ? <View style={styles.checkboxInner} /> : null}</View>
            <Text variant="body" className="text-neutral-700 ml-3">Published</Text>
          </Pressable>
          <View style={{ height: 20 }} />
          <View style={styles.modalActions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}><Text variant="label" weight="medium" className="text-neutral-600">Cancel</Text></Pressable>
            <Pressable onPress={handleSave} style={styles.saveBtn}><Text variant="label" weight="semiBold" className="text-white">Save</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function CategoryEditModal({ visible, onClose, item, onSave }: { visible: boolean; onClose: () => void; item: Category | null; onSave: (params: { id?: string; name: string; slug: string; type: 'job' | 'service'; isActive: boolean; sortOrder: number }) => Promise<void> }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [type, setType] = useState<'job' | 'service'>('job');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (item) { setName(item.name); setSlug(item.slug); setType(item.type); setIsActive(item.is_active); }
    else { setName(''); setSlug(''); setType('job'); setIsActive(true); }
  }, [item, visible]);

  const handleSave = async () => {
    if (!name.trim() || !slug.trim()) return;
    await onSave({ id: item?.id, name, slug, type, isActive, sortOrder: item?.sort_order ?? 0 });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text variant="h4" weight="bold" className="text-neutral-900">{item ? 'Edit Category' : 'New Category'}</Text>
          <View style={{ height: 16 }} />
          <TextInput style={styles.input} placeholder="Name" placeholderTextColor="#94A3B8" value={name} onChangeText={setName} />
          <View style={{ height: 12 }} />
          <TextInput style={styles.input} placeholder="Slug" placeholderTextColor="#94A3B8" value={slug} onChangeText={setSlug} autoCapitalize="none" />
          <View style={{ height: 12 }} />
          <View style={styles.typeRow}>
            <Pressable onPress={() => setType('job')} style={[styles.typeChip, type === 'job' && styles.typeChipActive]}>
              <Text variant="caption" weight="medium" className={type === 'job' ? 'text-primary-600' : 'text-neutral-500'}>Job Category</Text>
            </Pressable>
            <Pressable onPress={() => setType('service')} style={[styles.typeChip, type === 'service' && styles.typeChipActive]}>
              <Text variant="caption" weight="medium" className={type === 'service' ? 'text-primary-600' : 'text-neutral-500'}>Service Category</Text>
            </Pressable>
          </View>
          <View style={{ height: 12 }} />
          <Pressable onPress={() => setIsActive(!isActive)} style={styles.toggleRow}>
            <View style={[styles.checkbox, isActive && styles.checkboxActive]}>{isActive ? <View style={styles.checkboxInner} /> : null}</View>
            <Text variant="body" className="text-neutral-700 ml-3">Active</Text>
          </Pressable>
          <View style={{ height: 20 }} />
          <View style={styles.modalActions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}><Text variant="label" weight="medium" className="text-neutral-600">Cancel</Text></Pressable>
            <Pressable onPress={handleSave} style={styles.saveBtn}><Text variant="label" weight="semiBold" className="text-white">Save</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  tabRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  addAction: { paddingHorizontal: 20, paddingVertical: 8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#EFF6FF', alignSelf: 'flex-start' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, fontSize: 16, color: '#0F172A', backgroundColor: '#F8FAFC' },
  toggleRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { borderColor: '#2563EB', backgroundColor: '#2563EB' },
  checkboxInner: { width: 10, height: 6, borderRadius: 2, backgroundColor: '#fff' },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F1F5F9' },
  typeChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#2563EB' },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#2563EB', alignItems: 'center' },
});
