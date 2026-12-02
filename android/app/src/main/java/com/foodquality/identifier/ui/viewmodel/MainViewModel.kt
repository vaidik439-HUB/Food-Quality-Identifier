package com.foodquality.identifier.ui.viewmodel

import android.app.Application
import android.graphics.Bitmap
import android.util.Base64
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.foodquality.identifier.data.auth.AuthRepository
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.data.model.AdminHealthDto
import com.foodquality.identifier.data.model.AdminSecurityEventDto
import com.foodquality.identifier.data.model.AdminTelemetrySnapshotDto
import com.foodquality.identifier.data.model.AnalyzeImageRequest
import com.foodquality.identifier.data.model.AppPreferences
import com.foodquality.identifier.data.model.OpenFoodFactsProductDto
import com.foodquality.identifier.data.model.PantryItemEntity
import com.foodquality.identifier.data.model.ProduceDiagnosticDto
import com.foodquality.identifier.data.model.ResearchDossier
import com.foodquality.identifier.data.model.ScanHistoryItemEntity
import com.foodquality.identifier.data.network.ApiClient
import com.google.firebase.auth.FirebaseUser
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.io.ByteArrayOutputStream
import java.time.Instant

private const val BOOTSTRAP_ADMIN_EMAIL = "thakorharesh62613@gmail.com"

data class AppUiState(
    val user: FirebaseUser? = null,
    val isGuestMode: Boolean = false,
    val authLoading: Boolean = false,
    val authError: String? = null,
    val profileNotice: String? = null,
    val scanning: Boolean = false,
    val scanError: String? = null,
    val lastDiagnostic: ProduceDiagnosticDto? = null,
    val lastBarcodeProduct: OpenFoodFactsProductDto? = null,
    val pantryItems: List<PantryItemEntity> = emptyList(),
    val scanHistory: List<ScanHistoryItemEntity> = emptyList(),
    val selectedCategoryHint: String = "Auto-Detect",
    val selectedStorage: String = "Refrigerated (4°C)",
    val preferences: AppPreferences = AppPreferences(),
    val adminLoading: Boolean = false,
    val adminError: String? = null,
    val adminHealth: AdminHealthDto? = null,
    val adminTelemetry: AdminTelemetrySnapshotDto? = null,
    val adminSecurityEvents: List<AdminSecurityEventDto> = emptyList(),
) {
    val isVerifiedAccount: Boolean
        get() = user != null && user.isEmailVerified

    val isAdminUser: Boolean
        get() = user != null &&
            user.isEmailVerified &&
            user.email.equals(BOOTSTRAP_ADMIN_EMAIL, ignoreCase = true)
}

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val authRepo = AuthRepository()
    private val pantryRepo = PantryRepository(application.applicationContext)
    private val apiService = ApiClient.create(authRepo)

    private val _uiState = MutableStateFlow(
        AppUiState(
            pantryItems = pantryRepo.loadCachedPantry(),
            scanHistory = pantryRepo.loadCachedHistory(),
            preferences = pantryRepo.loadPreferences(),
        )
    )
    val uiState: StateFlow<AppUiState> = _uiState.asStateFlow()

    private var pantrySyncJob: Job? = null
    private var historySyncJob: Job? = null

    val researchDossiers: List<ResearchDossier> = listOf(
        ResearchDossier(
            id = "artificial-ripening",
            title = "Artificial Ripening: Ethylene vs. Calcium Carbide",
            category = "Fruit Ripening Chemistry",
            summary = "Calcium carbide (CaC2) is prohibited under FSSAI regulations due to arsenic and phosphorus hydride traces. Controlled ethylene gas (<= 100 ppm) is permitted.",
            visualCanObserve = "Skin color uniformity vs. stem greenness offers informal sorting clues only.",
            labRequired = "Arsenic/phosphine residues and chemical ripening verification require GC or ICP-MS laboratory tests.",
            keyTakeaways = listOf(
                "Wash mangoes and bananas under running water before peeling or cutting.",
                "Visual screening never certifies absence of prohibited chemical ripening agents.",
            ),
            authorityName = "FSSAI Guidance Note",
            authorityUrl = "https://www.fssai.gov.in/",
        ),
        ResearchDossier(
            id = "cold-chain",
            title = "Cold-Chain 4°C Threshold & Microbial Boundaries",
            category = "Food Microbiology",
            summary = "Holding perishables at or below 4°C slows pathogen replication across dairy, cut fruit, cooked meals, and raw proteins.",
            visualCanObserve = "Moisture pooling, surface slime, dull pigment, and visible mold spores.",
            labRequired = "Pathogens such as Salmonella, E. coli, or Listeria cannot be detected by camera photography.",
            keyTakeaways = listOf(
                "Distinguish 'Use By' (safety deadline) from 'Best Before' (peak quality).",
                "Discard bulging packs or off-odor items regardless of visual freshness score.",
            ),
            authorityName = "USDA FSIS Cold Storage",
            authorityUrl = "https://www.fsis.usda.gov/",
        ),
        ResearchDossier(
            id = "adulteration",
            title = "Adulteration Screening & Analytical Limits",
            category = "Analytical Chemistry",
            summary = "Milk urea or detergent, metanil yellow, or Sudan dyes lack reliable RGB signatures in consumer smartphone cameras.",
            visualCanObserve = "Coarse particulates, insect damage, foreign debris, or oil separation.",
            labRequired = "Requires FSSAI DART rapid spot reagents or NABL-accredited chromatography.",
            keyTakeaways = listOf(
                "Verify 14-digit FSSAI licence status directly on the official foscos.fssai.gov.in portal.",
                "App barcode checks validate 14-digit syntax only, not active government registration.",
            ),
            authorityName = "FSSAI FoSCoS Portal",
            authorityUrl = "https://foscos.fssai.gov.in/",
        ),
        ResearchDossier(
            id = "pesticide-washing",
            title = "Produce Surface Residues & Washing Chemistry",
            category = "Toxicology & Hygiene",
            summary = "Flowing potable water removes loose soil and surface microbes; a 1% baking-soda rinse can reduce some non-systemic residues.",
            visualCanObserve = "Surface dust, wax coating sheen, or mechanical bruising.",
            labRequired = "Systemic pesticide MRL compliance requires LC-MS/MS or GC-MS testing.",
            keyTakeaways = listOf(
                "Avoid washing delicate berries until immediately before eating to prevent mold.",
                "Trim bruised or punctured areas prior to cooking or storage.",
            ),
            authorityName = "Codex Alimentarius",
            authorityUrl = "https://www.fao.org/fao-who-codexalimentarius/",
        ),
    )

    init {
        viewModelScope.launch {
            authRepo.authStateFlow.collect { user ->
                _uiState.value = _uiState.value.copy(user = user)
                pantrySyncJob?.cancel()
                historySyncJob?.cancel()
                if (user != null && user.isEmailVerified) {
                    pantrySyncJob = viewModelScope.launch {
                        pantryRepo.observePantryItems(user.uid).collect { items ->
                            _uiState.value = _uiState.value.copy(pantryItems = items)
                        }
                    }
                    historySyncJob = viewModelScope.launch {
                        pantryRepo.observeHistoryItems(user.uid).collect { entries ->
                            _uiState.value = _uiState.value.copy(scanHistory = entries)
                        }
                    }
                }
            }
        }
    }

    fun enableGuestMode() {
        _uiState.value = _uiState.value.copy(isGuestMode = true, authError = null)
    }

    fun signIn(email: String, password: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(authLoading = true, authError = null)
            try {
                val user = authRepo.signInWithEmail(email, password)
                if (user != null && !user.isEmailVerified) {
                    _uiState.value = _uiState.value.copy(
                        authLoading = false,
                        authError = "Please verify your email address before syncing cloud pantry.",
                    )
                } else {
                    _uiState.value = _uiState.value.copy(authLoading = false, isGuestMode = false)
                }
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    authError = e.localizedMessage ?: "Sign-in failed.",
                )
            }
        }
    }

    fun register(name: String, email: String, password: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(authLoading = true, authError = null)
            try {
                authRepo.registerWithEmail(name, email, password)
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    authError = "Verification email sent. Check your inbox and tap Reload Verification.",
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    authError = e.localizedMessage ?: "Registration failed.",
                )
            }
        }
    }

    fun sendPasswordReset(email: String) {
        if (email.isBlank()) {
            _uiState.value = _uiState.value.copy(authError = "Enter your email address first to receive a reset link.")
            return
        }
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(authLoading = true, authError = null)
            try {
                authRepo.sendPasswordReset(email)
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    authError = "Password reset link sent to $email.",
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    authError = e.localizedMessage ?: "Unable to send password reset email.",
                )
            }
        }
    }

    fun reloadVerification() {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(authLoading = true, authError = null)
            try {
                val verified = authRepo.reloadAndCheckVerified()
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    user = authRepo.currentUser,
                    isGuestMode = if (verified) false else _uiState.value.isGuestMode,
                    authError = if (verified) null else "Email is not verified yet. Please click the verification link in your inbox.",
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    authError = e.localizedMessage ?: "Unable to refresh verification status.",
                )
            }
        }
    }

    fun updateDisplayName(name: String) {
        if (name.isBlank()) return
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(authLoading = true, profileNotice = null)
            try {
                val updated = authRepo.updateDisplayName(name)
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    user = updated,
                    profileNotice = "Display name updated.",
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    authLoading = false,
                    profileNotice = e.localizedMessage ?: "Failed to update profile name.",
                )
            }
        }
    }

    fun clearProfileNotice() {
        _uiState.value = _uiState.value.copy(profileNotice = null)
    }

    fun signOut() {
        authRepo.signOut()
        _uiState.value = _uiState.value.copy(
            isGuestMode = false,
            user = null,
            adminHealth = null,
            adminTelemetry = null,
            adminSecurityEvents = emptyList(),
        )
    }

    fun setThemeMode(mode: String) {
        val updated = _uiState.value.preferences.copy(themeMode = mode)
        pantryRepo.savePreferences(updated)
        _uiState.value = _uiState.value.copy(preferences = updated)
    }

    fun setTimezone(tz: String) {
        val updated = _uiState.value.preferences.copy(timezone = tz)
        pantryRepo.savePreferences(updated)
        _uiState.value = _uiState.value.copy(preferences = updated)
    }

    fun setRemindersEnabled(enabled: Boolean) {
        val updated = _uiState.value.preferences.copy(remindersEnabled = enabled)
        pantryRepo.savePreferences(updated)
        _uiState.value = _uiState.value.copy(preferences = updated)
    }

    fun setCategoryHint(cat: String) {
        _uiState.value = _uiState.value.copy(selectedCategoryHint = cat)
    }

    fun setStorageCondition(storage: String) {
        _uiState.value = _uiState.value.copy(selectedStorage = storage)
    }

    fun analyzeBitmap(bitmap: Bitmap) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(scanning = true, scanError = null)
            try {
                val scaled = scaleBitmap(bitmap, 1024)
                val out = ByteArrayOutputStream()
                scaled.compress(Bitmap.CompressFormat.JPEG, 82, out)
                val base64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)

                val state = _uiState.value
                val resp = apiService.analyzeFood(
                    AnalyzeImageRequest(
                        imageBase64 = base64,
                        mimeType = "image/jpeg",
                        storageCondition = state.selectedStorage,
                        categoryHint = state.selectedCategoryHint.takeIf { it != "Auto-Detect" },
                        language = "en",
                    )
                )
                val body = resp.body()
                if (resp.isSuccessful && body?.diagnostic != null) {
                    val diag = body.diagnostic
                    _uiState.value = _uiState.value.copy(
                        scanning = false,
                        lastDiagnostic = diag,
                        scanError = null,
                    )
                    val uid = state.user?.takeIf { it.isEmailVerified }?.uid
                    pantryRepo.recordHistory(
                        uid,
                        ScanHistoryItemEntity(
                            id = "hist-${System.currentTimeMillis()}",
                            itemName = diag.itemName,
                            category = diag.category,
                            scanType = "photo",
                            freshnessScore = diag.freshnessScore,
                            verdict = diag.verdict,
                            scannedAt = Instant.now().toString(),
                        ),
                    )
                    _uiState.value = _uiState.value.copy(scanHistory = pantryRepo.loadCachedHistory())
                } else {
                    val errText = body?.error ?: when (resp.code()) {
                        401, 403 -> "Sign in with a verified Firebase account to use Cloud AI screening."
                        429 -> "Rate limit reached. Please wait a moment and try again."
                        else -> "Unable to analyze food photo right now (HTTP ${resp.code()})."
                    }
                    _uiState.value = _uiState.value.copy(scanning = false, scanError = errText)
                }
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    scanning = false,
                    scanError = e.localizedMessage ?: "Network failure during food screening.",
                )
            }
        }
    }

    fun lookupBarcode(code: String) {
        val clean = code.trim()
        if (clean.isBlank()) return
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(scanning = true, scanError = null)
            try {
                val resp = apiService.lookupBarcode(clean)
                val body = resp.body()
                if (resp.isSuccessful && body?.found == true && body.product != null) {
                    val prod = body.product
                    _uiState.value = _uiState.value.copy(
                        scanning = false,
                        lastBarcodeProduct = prod,
                    )
                    val uid = _uiState.value.user?.takeIf { it.isEmailVerified }?.uid
                    pantryRepo.recordHistory(
                        uid,
                        ScanHistoryItemEntity(
                            id = "hist-${System.currentTimeMillis()}",
                            itemName = prod.productName,
                            category = prod.categories.ifBlank { "Packaged Food" },
                            scanType = "barcode",
                            verdict = "Barcode #${prod.barcode}",
                            scannedAt = Instant.now().toString(),
                        ),
                    )
                    _uiState.value = _uiState.value.copy(scanHistory = pantryRepo.loadCachedHistory())
                } else {
                    _uiState.value = _uiState.value.copy(
                        scanning = false,
                        scanError = body?.error ?: "Product barcode $clean was not found in public catalogs.",
                    )
                }
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    scanning = false,
                    scanError = e.localizedMessage ?: "Barcode lookup failed.",
                )
            }
        }
    }

    fun addManualPantryItem(
        name: String,
        category: String,
        expiryIso: String,
        storageZone: String = "fridge",
    ) {
        val entity = PantryItemEntity(
            id = "item-${System.currentTimeMillis()}",
            itemName = name.trim(),
            category = category.ifBlank { "Produce" },
            expiryDate = expiryIso.trim(),
            storageZone = storageZone,
            scannedAt = Instant.now().toString(),
        )
        saveEntity(entity)
    }

    fun editPantryItem(item: PantryItemEntity) {
        val next = _uiState.value.pantryItems.map { if (it.id == item.id) item else it }
        _uiState.value = _uiState.value.copy(pantryItems = next)
        pantryRepo.saveCachedPantry(next)
        val uid = _uiState.value.user?.takeIf { it.isEmailVerified }?.uid ?: return
        viewModelScope.launch {
            runCatching { pantryRepo.savePantryItem(uid, item) }
        }
    }

    fun saveLastDiagnosticToPantry() {
        val diag = _uiState.value.lastDiagnostic ?: return
        val entity = PantryItemEntity(
            id = "scan-${System.currentTimeMillis()}",
            itemName = diag.itemName,
            category = diag.category,
            freshnessScore = diag.freshnessScore,
            verdict = diag.verdict,
            storageCondition = _uiState.value.selectedStorage,
            scannedAt = Instant.now().toString(),
        )
        saveEntity(entity)
    }

    private fun saveEntity(entity: PantryItemEntity) {
        val next = listOf(entity) + _uiState.value.pantryItems
        _uiState.value = _uiState.value.copy(pantryItems = next)
        pantryRepo.saveCachedPantry(next)
        val uid = _uiState.value.user?.takeIf { it.isEmailVerified }?.uid ?: return
        viewModelScope.launch {
            runCatching { pantryRepo.savePantryItem(uid, entity) }
        }
    }

    fun updateStatus(itemId: String, status: String) {
        val next = _uiState.value.pantryItems.map {
            if (it.id == itemId) it.copy(status = status) else it
        }
        _uiState.value = _uiState.value.copy(pantryItems = next)
        pantryRepo.saveCachedPantry(next)
        val uid = _uiState.value.user?.takeIf { it.isEmailVerified }?.uid ?: return
        viewModelScope.launch {
            runCatching { pantryRepo.updateItemStatus(uid, itemId, status) }
        }
    }

    fun deletePantryItem(itemId: String) {
        val next = _uiState.value.pantryItems.filterNot { it.id == itemId }
        _uiState.value = _uiState.value.copy(pantryItems = next)
        pantryRepo.saveCachedPantry(next)
        val uid = _uiState.value.user?.takeIf { it.isEmailVerified }?.uid ?: return
        viewModelScope.launch {
            runCatching { pantryRepo.deletePantryItem(uid, itemId) }
        }
    }

    fun deleteHistoryEntry(entryId: String) {
        val next = _uiState.value.scanHistory.filterNot { it.id == entryId }
        _uiState.value = _uiState.value.copy(scanHistory = next)
        val uid = _uiState.value.user?.takeIf { it.isEmailVerified }?.uid
        viewModelScope.launch {
            runCatching { pantryRepo.deleteHistoryEntry(uid, entryId) }
        }
    }

    fun loadAdminMonitoring() {
        if (!_uiState.value.isAdminUser) {
            _uiState.value = _uiState.value.copy(
                adminError = "Admin console requires a verified bootstrap admin account.",
            )
            return
        }
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(adminLoading = true, adminError = null)
            try {
                val healthDeferred = async { apiService.getAdminHealth() }
                val telDeferred = async { apiService.getAdminTelemetry() }
                val secDeferred = async { apiService.getAdminSecurityEvents() }

                val healthResp = healthDeferred.await()
                val telResp = telDeferred.await()
                val secResp = secDeferred.await()

                if (!healthResp.isSuccessful && healthResp.code() in listOf(401, 403)) {
                    _uiState.value = _uiState.value.copy(
                        adminLoading = false,
                        adminError = "Access denied by server admin authorization check (HTTP ${healthResp.code()}).",
                    )
                    return@launch
                }

                _uiState.value = _uiState.value.copy(
                    adminLoading = false,
                    adminHealth = healthResp.body(),
                    adminTelemetry = telResp.body()?.telemetry,
                    adminSecurityEvents = secResp.body()?.events.orEmpty(),
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    adminLoading = false,
                    adminError = e.localizedMessage ?: "Failed to load admin telemetry.",
                )
            }
        }
    }

    private fun scaleBitmap(src: Bitmap, maxDim: Int): Bitmap {
        val w = src.width
        val h = src.height
        if (w <= maxDim && h <= maxDim) return src
        val ratio = minOf(maxDim.toFloat() / w, maxDim.toFloat() / h)
        return Bitmap.createScaledBitmap(src, (w * ratio).toInt(), (h * ratio).toInt(), true)
    }
}
