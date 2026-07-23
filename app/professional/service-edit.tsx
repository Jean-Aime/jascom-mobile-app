import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, X, Wrench, DollarSign, Tag } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useCreateService, useUpdateService, useMyServices } from '@/src/hooks/useServices';
import { serviceFormSchema, type ServiceFormValues } from '@/src/features/customer/schemas';

const categories = [
  { id: 'plumbing', label: 'Plumbing' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'tutoring', label: 'Tutoring' },
  { id: 'mechanic', label: 'Mechanic' },
  { id: 'legal', label: 'Legal' },
  { id: 'tech', label: 'IT Support' },
  { id: 'construction', label: 'Construction' },
  { id: 'beauty', label: 'Beauty' },
  { id: 'other', label: 'Other' },
];

const priceUnits = [
  { id: 'hour', label: 'Per Hour' },
  { id: 'day', label: 'Per Day' },
  { id: 'fixed', label: 'Fixed Price' },
  { id: 'project', label: 'Per Project' },
];

export default function ServiceEditScreen() {
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const user = useAuthStore((s) => s.user);
  const createService = useCreateService();
  const updateService = useUpdateService();
  const { data: services } = useMyServices();
  const editingService = editId ? services?.find((s) => s.id === editId) : undefined;
  const [includedItems, setIncludedItems] = useState<string[]>(editingService?.included_items ?? []);
  const [excludedItems, setExcludedItems] = useState<string[]>(editingService?.excluded_items ?? []);
  const [requirements, setRequirements] = useState<string[]>(editingService?.requirements ?? []);
  const [itemInput, setItemInput] = useState('');
  const [activeList, setActiveList] = useState<'included' | 'excluded' | 'requirements'>('included');

  const { control, handleSubmit } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: editingService ? {
      title: editingService.title,
      description: editingService.description,
      category: editingService.category,
      price: editingService.price,
      price_unit: editingService.price_unit,
      estimated_duration: editingService.estimated_duration ?? '',
      service_area: editingService.service_area ?? '',
      location: editingService.location ?? '',
      is_available: editingService.is_available,
      included_items: editingService.included_items,
      excluded_items: editingService.excluded_items,
      requirements: editingService.requirements,
    } : {
      title: '', description: '', category: 'other', price: 0, price_unit: 'hour',
      estimated_duration: '', service_area: '', location: '', is_available: true,
      included_items: [], excluded_items: [], requirements: [],
    },
  });

  const addItem = () => {
    if (!itemInput.trim()) return;
    if (activeList === 'included') setIncludedItems([...includedItems, itemInput.trim()]);
    else if (activeList === 'excluded') setExcludedItems([...excludedItems, itemInput.trim()]);
    else setRequirements([...requirements, itemInput.trim()]);
    setItemInput('');
  };

  const removeItem = (list: 'included' | 'excluded' | 'requirements', index: number) => {
    if (list === 'included') setIncludedItems(includedItems.filter((_, i) => i !== index));
    else if (list === 'excluded') setExcludedItems(excludedItems.filter((_, i) => i !== index));
    else setRequirements(requirements.filter((_, i) => i !== index));
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!user) { Alert.alert('Error', 'Not authenticated'); return; }
    const payload = {
      provider_id: user.id,
      title: values.title,
      description: values.description,
      category: values.category,
      price: values.price,
      price_unit: values.price_unit,
      estimated_duration: values.estimated_duration || null,
      service_area: values.service_area || null,
      location: values.location || null,
      is_available: values.is_available,
      included_items: includedItems,
      excluded_items: excludedItems,
      requirements: requirements,
    };

    try {
      if (editId) {
        await updateService.mutateAsync({ id: editId, ...payload });
      } else {
        await createService.mutateAsync(payload);
      }
      Alert.alert('Success', editId ? 'Service updated!' : 'Service created!', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save service');
    }
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">{editId ? 'Edit Service' : 'Create Service'}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Wrench size={18} color="#2563EB" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Service Details</Text></View>
          <View style={styles.formGap}>
            <Controller control={control} name="title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Service Title" placeholder="e.g. Residential Electrical Wiring" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="description" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Description" placeholder="Describe your service..." value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} multiline numberOfLines={4} style={{ minHeight: 100 }} />
            )} />
            <Controller control={control} name="category" render={({ field: { onChange, value } }) => (
              <View>
                <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {categories.map((c) => (
                    <Pressable key={c.id} onPress={() => onChange(c.id as ServiceFormValues['category'])} style={[styles.chip, value === c.id && styles.chipActive]}>
                      <Text variant="caption" weight="medium" className={value === c.id ? 'text-primary-600' : 'text-neutral-500'}>{c.label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><DollarSign size={18} color="#22C55E" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Pricing</Text></View>
          <View style={styles.formGap}>
            <Controller control={control} name="price" render={({ field: { onChange, value }, fieldState: { error } }) => (
              <Input label="Price ($)" placeholder="75" value={String(value)} onChangeText={(v) => onChange(v ? Number(v) : 0)} keyboardType="numeric" error={error?.message} />
            )} />
            <Controller control={control} name="price_unit" render={({ field: { onChange, value } }) => (
              <View>
                <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Pricing Type</Text>
                <View style={styles.chipRow}>
                  {priceUnits.map((u) => (
                    <Pressable key={u.id} onPress={() => onChange(u.id as ServiceFormValues['price_unit'])} style={[styles.chip, value === u.id && styles.chipActive]}>
                      <Text variant="caption" weight="medium" className={value === u.id ? 'text-primary-600' : 'text-neutral-500'}>{u.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )} />
            <Controller control={control} name="estimated_duration" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Estimated Duration" placeholder="e.g. 2-4 hours" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <Controller control={control} name="location" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Location" placeholder="e.g. New York, NY" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <Controller control={control} name="service_area" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Service Area" placeholder="e.g. All NYC boroughs" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><Tag size={18} color="#F59E0B" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Service Items</Text></View>
          <View style={styles.tabRow}>
            {(['included', 'excluded', 'requirements'] as const).map((t) => (
              <Pressable key={t} onPress={() => setActiveList(t)} style={[styles.tab, activeList === t && styles.tabActive]}>
                <Text variant="caption" weight="medium" className={activeList === t ? 'text-primary-600' : 'text-neutral-500'}>{t === 'included' ? "What's Included" : t === 'excluded' ? "What's Not" : 'Requirements'}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.inputRow}>
            <Input placeholder={`Add ${activeList === 'included' ? 'included item' : activeList === 'excluded' ? 'excluded item' : 'requirement'}...`} value={itemInput} onChangeText={setItemInput} className="flex-1" />
            <Pressable onPress={addItem} style={styles.addBtn}><Plus size={20} color="#2563EB" strokeWidth={2} /></Pressable>
          </View>
          {(activeList === 'included' ? includedItems : activeList === 'excluded' ? excludedItems : requirements).map((item, i) => (
            <View key={i} style={styles.listItem}>
              <Text variant="body" className="text-neutral-700 flex-1">{item}</Text>
              <Pressable onPress={() => removeItem(activeList, i)} hitSlop={8}><X size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Button variant="primary" size="lg" className="flex-1" loading={createService.isPending || updateService.isPending} onPress={onSubmit}>
          <Text variant="label" weight="semiBold" className="text-white">{editId ? 'Save Changes' : 'Create Service'}</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  formGap: { gap: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  chipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  bottomBar: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
});
