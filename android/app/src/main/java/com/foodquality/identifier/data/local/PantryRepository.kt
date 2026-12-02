package com.foodquality.identifier.data.local

import android.content.Context
import com.foodquality.identifier.data.model.AppPreferences
import com.foodquality.identifier.data.model.PantryItemEntity
import com.foodquality.identifier.data.model.ScanHistoryItemEntity
import com.google.firebase.firestore.FirebaseFirestore
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

class PantryRepository(
    context: Context,
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance(),
) {
    private val prefs = context.getSharedPreferences("fqi_pantry_cache", Context.MODE_PRIVATE)
    private val gson = Gson()

    fun loadPreferences(): AppPreferences {
        val theme = prefs.getString("pref_theme_mode", "system") ?: "system"
        val tz = prefs.getString("pref_timezone", ZoneId.systemDefault().id) ?: "Asia/Kolkata"
        val reminders = prefs.getBoolean("pref_reminders_enabled", true)
        return AppPreferences(
            themeMode = theme,
            timezone = tz,
            remindersEnabled = reminders,
        )
    }

    fun savePreferences(preferences: AppPreferences) {
        prefs.edit()
            .putString("pref_theme_mode", preferences.themeMode)
            .putString("pref_timezone", preferences.timezone)
            .putBoolean("pref_reminders_enabled", preferences.remindersEnabled)
            .apply()
    }

    fun loadCachedPantry(): List<PantryItemEntity> {
        val raw = prefs.getString("pantry_items", null) ?: return emptyList()
        return try {
            val type = object : TypeToken<List<PantryItemEntity>>() {}.type
            gson.fromJson(raw, type) ?: emptyList()
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveCachedPantry(items: List<PantryItemEntity>) {
        prefs.edit().putString("pantry_items", gson.toJson(items)).apply()
    }

    fun loadCachedHistory(): List<ScanHistoryItemEntity> {
        val raw = prefs.getString("scan_history", null) ?: return emptyList()
        return try {
            val type = object : TypeToken<List<ScanHistoryItemEntity>>() {}.type
            gson.fromJson(raw, type) ?: emptyList()
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveCachedHistory(entries: List<ScanHistoryItemEntity>) {
        prefs.edit().putString("scan_history", gson.toJson(entries)).apply()
    }

    fun observePantryItems(uid: String): Flow<List<PantryItemEntity>> = callbackFlow {
        val reg = firestore.collection("users").document(uid)
            .collection("pantry")
            .addSnapshotListener { snapshot, error ->
                if (error != null) return@addSnapshotListener
                val items = snapshot?.documents?.mapNotNull { doc ->
                    val diag = doc.get("diagnostic") as? Map<*, *>
                    PantryItemEntity(
                        id = doc.id,
                        itemName = (diag?.get("itemName") as? String) ?: doc.getString("itemName") ?: doc.id,
                        category = (diag?.get("category") as? String) ?: "Produce",
                        brand = doc.getString("brand") ?: "",
                        barcode = doc.getString("barcode") ?: "",
                        freshnessScore = (diag?.get("freshnessScore") as? Number)?.toInt() ?: 85,
                        verdict = (diag?.get("verdict") as? String) ?: "Peak Freshness",
                        storageCondition = doc.getString("storageCondition") ?: "Refrigerated (4°C)",
                        storageZone = doc.getString("storageZone") ?: "fridge",
                        expiryDate = doc.getString("expiryDate") ?: "",
                        dateType = doc.getString("dateType") ?: "best_before",
                        status = doc.getString("status") ?: "active",
                        scannedAt = doc.getString("scannedAt") ?: Instant.now().toString(),
                        notes = doc.getString("notes") ?: "",
                    )
                }.orEmpty()
                saveCachedPantry(items)
                trySend(items)
            }
        awaitClose { reg.remove() }
    }

    fun observeHistoryItems(uid: String): Flow<List<ScanHistoryItemEntity>> = callbackFlow {
        val reg = firestore.collection("users").document(uid)
            .collection("scanHistory")
            .addSnapshotListener { snapshot, error ->
                if (error != null) return@addSnapshotListener
                val items = snapshot?.documents?.mapNotNull { doc ->
                    ScanHistoryItemEntity(
                        id = doc.id,
                        itemName = doc.getString("itemName") ?: doc.id,
                        category = doc.getString("category") ?: "Produce",
                        scanType = doc.getString("scanType") ?: "photo",
                        freshnessScore = doc.getLong("freshnessScore")?.toInt(),
                        verdict = doc.getString("verdict") ?: "",
                        scannedAt = doc.getString("scannedAt") ?: "",
                    )
                }?.sortedByDescending { it.scannedAt }.orEmpty()
                saveCachedHistory(items)
                trySend(items)
            }
        awaitClose { reg.remove() }
    }

    suspend fun savePantryItem(uid: String, item: PantryItemEntity) {
        val payload = hashMapOf(
            "id" to item.id,
            "imageUrl" to "",
            "scannedAt" to item.scannedAt.ifBlank { Instant.now().toString() },
            "storageCondition" to item.storageCondition,
            "storageZone" to item.storageZone,
            "expiryDate" to item.expiryDate,
            "dateType" to item.dateType,
            "status" to item.status,
            "brand" to item.brand,
            "barcode" to item.barcode,
            "notes" to item.notes,
            "isLiveAiScan" to true,
            "diagnostic" to hashMapOf(
                "itemName" to item.itemName,
                "category" to item.category,
                "freshnessScore" to item.freshnessScore,
                "verdict" to item.verdict,
                "verdictAction" to item.verdict,
                "confidence" to 75,
                "shelfLifeEstimate" to if (item.expiryDate.isNotBlank()) "Expires ${item.expiryDate}" else "3-5 days",
                "nutritionalRetention" to "Logged via Android companion",
                "microbialRisk" to if (item.freshnessScore < 50) "High" else "Low",
                "storageRecommendation" to item.storageCondition,
            ),
        )
        firestore.collection("users").document(uid)
            .collection("pantry").document(item.id)
            .set(payload)
            .await()
    }

    suspend fun updateItemStatus(uid: String, itemId: String, status: String) {
        firestore.collection("users").document(uid)
            .collection("pantry").document(itemId)
            .update("status", status)
            .await()
    }

    suspend fun deletePantryItem(uid: String, itemId: String) {
        firestore.collection("users").document(uid)
            .collection("pantry").document(itemId)
            .delete()
            .await()
    }

    suspend fun recordHistory(uid: String?, entry: ScanHistoryItemEntity) {
        val updated = (listOf(entry) + loadCachedHistory().filterNot { it.id == entry.id }).take(60)
        saveCachedHistory(updated)
        if (!uid.isNullOrBlank()) {
            val payload = hashMapOf(
                "id" to entry.id,
                "itemName" to entry.itemName,
                "category" to entry.category,
                "scanType" to entry.scanType,
                "freshnessScore" to entry.freshnessScore,
                "verdict" to entry.verdict,
                "scannedAt" to entry.scannedAt,
            )
            firestore.collection("users").document(uid)
                .collection("scanHistory").document(entry.id)
                .set(payload)
                .await()
        }
    }

    suspend fun deleteHistoryEntry(uid: String?, entryId: String) {
        val updated = loadCachedHistory().filterNot { it.id == entryId }
        saveCachedHistory(updated)
        if (!uid.isNullOrBlank()) {
            firestore.collection("users").document(uid)
                .collection("scanHistory").document(entryId)
                .delete()
                .await()
        }
    }

    companion object {
        fun resolveZone(tzName: String): ZoneId {
            return try {
                ZoneId.of(tzName)
            } catch (_: Exception) {
                ZoneId.systemDefault()
            }
        }

        fun computeDaysRemaining(expiryIso: String, timezone: String = ZoneId.systemDefault().id): Long? {
            if (expiryIso.isBlank()) return null
            return try {
                val target = LocalDate.parse(expiryIso.take(10))
                val today = LocalDate.now(resolveZone(timezone))
                ChronoUnit.DAYS.between(today, target)
            } catch (_: Exception) {
                null
            }
        }
    }
}
