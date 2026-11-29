import { Ionicons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useShareIntentContext } from 'expo-share-intent'
import { useEffect, useState } from 'react'
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button, Card } from '@/components/ui'
import { useConnection } from '@/connection/ConnectionContext'
import { useOcr } from '@/ml/OcrContext'
import { useSaveMemory } from '@/ml/useSaveMemory'
import { useTheme } from '@/theme/ThemeContext'
import { SUCCESS } from '@/theme/colors'

export default function ShareScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { skin, tokens } = useTheme()
  const { state } = useConnection()
  const { extractText, downloadProgress } = useOcr()
  const saveMemory = useSaveMemory()
  const { shareIntent, hasShareIntent, resetShareIntent } = useShareIntentContext()
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrFailed, setOcrFailed] = useState(false)
  const [done, setDone] = useState(false)
  const [syncedToDesktop, setSyncedToDesktop] = useState(false)
  const [seededFor, setSeededFor] = useState<string | null>(null)

  // A shared image (e.g. a screenshot) arrives as a file with an image/* mime type.
  const sharedImage = hasShareIntent
    ? (shareIntent.files?.find((f) => f.mimeType?.startsWith('image/'))?.path ?? null)
    : null

  // Seed the form from an incoming share intent. This is render-phase state
  // adjustment (React's "adjusting state when an input changes" pattern), not an
  // effect — it re-seeds only when a genuinely new intent arrives.
  const intentKey = hasShareIntent
    ? `${shareIntent.text ?? ''}|${shareIntent.webUrl ?? ''}|${sharedImage ?? ''}`
    : null
  if (intentKey && intentKey !== seededFor) {
    setSeededFor(intentKey)
    setText(shareIntent.text ?? shareIntent.webUrl ?? '')
    setUrl(shareIntent.webUrl ?? '')
    setTitle(shareIntent.meta?.title ?? '')
    setImage(sharedImage)
    setOcrFailed(false)
  }

  // When an image comes in, extract its text on-device and drop it into the note
  // (only if the share didn't already include text). The result stays editable.
  useEffect(() => {
    if (!image) return
    let cancelled = false
    void (async () => {
      setOcrBusy(true)
      setOcrFailed(false)
      try {
        const extracted = await extractText(image)
        if (!cancelled && extracted.trim()) setText((prev) => (prev.trim() ? prev : extracted))
      } catch {
        if (!cancelled) setOcrFailed(true)
      } finally {
        if (!cancelled) setOcrBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [image, extractText])

  const client = state.status === 'paired' ? state.client : null

  const save = useMutation({
    mutationFn: async () => {
      const trimmed = text.trim()
      const titleVal = title.trim() || undefined
      const urlVal = url.trim() || undefined
      // Save on-device first (works offline / unpaired); when paired, useSaveMemory also
      // pushes it to the desktop (and refreshes the Saved list on success). Wait for the
      // push (capped at a few seconds) so the confirmation can say whether it reached it.
      const { synced } = await saveMemory(
        {
          text: trimmed,
          title: titleVal ?? null,
          sourceUrl: urlVal ?? null,
          source: image ? 'mobile-image' : hasShareIntent ? 'mobile-share' : 'mobile',
        },
        undefined,
        { awaitSync: true },
      )
      return synced
    },
    onSuccess: (synced) => {
      setSyncedToDesktop(synced === true)
      resetShareIntent()
      setDone(true)
    },
  })

  const close = () => {
    resetShareIntent()
    if (router.canGoBack()) router.back()
    else router.replace('/(tabs)')
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-bg"
    >
      <View
        style={{ paddingTop: insets.top + 8 }}
        className="flex-row items-center justify-between px-4 pb-2"
      >
        <Text className="text-xl font-bold text-fg">Save to 2brn</Text>
        <Pressable
          accessibilityLabel="Close"
          onPress={close}
          className="h-9 w-9 items-center justify-center"
        >
          <Ionicons name="close" size={24} color={tokens.colors.muted} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
      >
        {done ? (
          <View className="items-center py-12">
            <Ionicons name="checkmark-circle" size={56} color={SUCCESS} />
            <Text className="mt-3 text-lg font-semibold text-fg">
              Saved to your phone
            </Text>
            <Text className="mt-1 text-center text-sm text-muted">
              {!client
                ? "It's saved on-device and searchable offline."
                : syncedToDesktop
                  ? "It's saved on-device and synced to your desktop."
                  : "It's saved on-device. Your desktop couldn't be reached right now, so it wasn't synced."}
            </Text>
            <View className="mt-6 w-full gap-3">
              <Button label="Done" onPress={close} />
            </View>
          </View>
        ) : (
          <Card>
            {image ? (
              <View className="mb-3">
                <Image
                  source={{ uri: image }}
                  style={{ width: '100%', height: 160, borderRadius: 8 }}
                  resizeMode="cover"
                />
                {ocrBusy ? (
                  <Text className="mt-2 text-center text-xs text-muted">
                    Reading text from image…
                    {downloadProgress < 1 ? ` ${Math.round(downloadProgress * 100)}%` : ''}
                  </Text>
                ) : ocrFailed ? (
                  <Text className="mt-2 text-center text-xs text-amber-500">
                    Couldn&apos;t read text from this image — type your note below.
                  </Text>
                ) : null}
              </View>
            ) : null}
            <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
              Title (optional)
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="A short title"
              placeholderTextColor={tokens.colors.muted}
              className="mb-3 rounded-lg border border-border px-3 py-2 text-fg"
              style={skin === 'minimal' ? { borderRadius: 0 } : undefined}
            />
            <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
              Note
            </Text>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="What do you want to remember?"
              placeholderTextColor={tokens.colors.muted}
              multiline
              textAlignVertical="top"
              className="mb-3 min-h-[120px] rounded-lg border border-border px-3 py-2 text-fg"
              style={skin === 'minimal' ? { borderRadius: 0 } : undefined}
            />
            <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
              Source URL (optional)
            </Text>
            <TextInput
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://…"
              placeholderTextColor={tokens.colors.muted}
              className="mb-4 rounded-lg border border-border px-3 py-2 text-fg"
              style={skin === 'minimal' ? { borderRadius: 0 } : undefined}
            />
            {save.isError ? (
              <Text className="mb-3 text-sm text-red-500">
                Couldn&apos;t save. Please try again.
              </Text>
            ) : null}
            <Button
              label="Save to 2brn"
              loading={save.isPending}
              disabled={!text.trim()}
              onPress={() => save.mutate()}
            />
            {!client ? (
              <Text className="mt-3 text-center text-xs text-muted">
                Saved on your phone. Connect a desktop later to sync.
              </Text>
            ) : null}
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
