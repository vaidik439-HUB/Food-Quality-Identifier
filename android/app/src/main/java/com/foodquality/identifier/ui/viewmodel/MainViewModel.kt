package com.foodquality.identifier.ui.viewmodel

import android.app.Application
import android.graphics.Bitmap
import android.util.Base64
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.foodquality.identifier.data.auth.AuthRepository
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.data.model.AnalyzeImageRequest
import com.foodquality.identifier.data.model.OpenFoodFactsProductDto
import com.foodquality.identifier.data.model.PantryItemEntity
import com.foodquality.identifier.data.model.ProduceDiagnosticDto
import com.foodquality.identifier.data.model.ResearchDossier
import com.foodquality.identifier.data.model.ScanHistoryItemEntity
import com.foodquality.identifier.data.network.ApiClient
import com.google.firebase.auth.FirebaseUser
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.io.ByteArrayOutputStream
import java.time.Instant

data class AppUiState(
    val user: FirebaseUser? = null,
    val isGuestMode: Boolean = false,
    val authLoading: Boolean = false,
    val authError: String? = null,
    val scanning: Boolean = false,
    val scanError: String? = null,
    val lastDiagnostic: ProduceDiagnosticDto? = null,
    val lastBarcodeProduct: OpenFoodFactsProductDto? = null,
    val pantryItems: List<PantryItemEntity> = emptyList(),
    val scanHistory: List<ScanHistoryItemEntity> = emptyList(),
    val selectedCategoryHint: String = "Auto-Detect",
    val selectedStorage: String = "Refrigerated (4°C)",
)

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val authRepo = AuthRepository()
    private val pantryRepo = PantryRepository(application.applicationContext)
    private val apiService = ApiClient.create(authRepo)

    private val _uiState = MutableStateFlow(
        AppUiState(
            pantryItems = pantryRepo.loadCachedPantry(),
            scanHistory = pantryRepo.loadCachedHistory(),
        )
    )
    val uiState: StateFlow<AppUiState> = _uiState.asStateFlow()

    private var pantrySyncJob: Job? = null

    val researchDossiers: List<ResearchDossier> = listOf(
        ResearchDossier(
            id = "artificial-ripening",
            title = "Artificial Ripening: Ethylene vs. Calcium Carbide",
            category = "Fruit Ripening Chemistry",
            summary = "Calcium carbide (CaC2) is prohibited under FSSAI regulations due to arsenic/phosphorus hydride traces. Controlled ethylene gas (<= 100 ppm) is permitted.",
            visualCanObserve = "Skin color uniformity vs. stem greenness gives informal sorting hints only.",
            labRequired = "Arsenic/phosphine residues and chemical ripening verification require GC/ICP-MS lab tests.",
            keyTakeaways = listOf(
                "Wash mangoes and bananas under running water before cutting.",
                "Visual screening never certifies chemical adulteration absence.",
            ),
            authorityName = "FSSAI Guidance Note",
            authorityUrl = "https://www.fssai.gov.in/",
        ),
        ResearchDossier(
            id = "cold-chain",
            title = "Cold-Chain 4°C Threshold & Microbial Boundaries",
            category = "Food Microbiology",
            summary = "Keeping perishables at or below 4°C slows pathogen replication across dairy, cut fruit, cooked meals, and meats.",
            visualCanObserve = "Moisture pooling, surface slime, dull pigment, and fungal spores.",
            labRequired = "Pathogens such as Salmonella or Listeria cannot be detected by camera photography.",
            keyTakeaways = listOf(
                "Distinguish 'Use By' (safety deadline) from 'Best Before' (peak quality).",
                "Discard bulging packs or off-odor items regardless of visual score.",
            ),
            authorityName = "USDA FSIS Cold Storage",
            authorityUrl = "https://www.fsis.usda.gov/",
        ),
        ResearchDossier(
            id = "adulteration",
            title = "Adulteration Screening & Lab Testing Limits",
            category = "Analytical Chemistry",
            summary = "Milk urea/detergent, metanil yellow, or Sudan dyes lack reliable visual RGB signatures.",
            visualCanObserve = "Visible particulates, insect damage, or oil clouding.",
            labRequired = "Requires FSSAI DART rapid spot reagents or NABL-accredited chromatography.",
            keyTakeaways = listOf(
                "Validate 14-digit FSSAI licence status on foscos.fssai.gov.in.",
            ),
            authorityName = "FSSAI FoSCoS Portal",
            authorityUrl = "https://foscos.fssai.gov.in/",
        ),
    )

    init {
        viewModelScope.launch {
            authRepo.authStateFlow.collect { user ->
                _uiState.value = _uiState.value.copy(user = user)
                pantrySyncJob?.cancel()
                if (user != null && user.isEmailVerified) {
                    pantrySyncJob = viewModelScope.launch {
                        pantryRepo.observePantryItems(user.uid).collect { items ->
                            _uiState.value = _uiState.value.copy(pantryItems = items)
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

    fun signOut() {
        authRepo.signOut()
        _uiState.value = _uiState.value.copy(isGuestMode = false, user = null)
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

    private fun scaleBitmap(src: Bitmap, maxDim: Int): Bitmap {
        val w = src.width
        val h = src.height
        if (w <= maxDim && h <= maxDim) return src
        val ratio = minOf(maxDim.toFloat() / w, maxDim.toFloat() / h)
        return Bitmap.createScaledBitmap(src, (w * ratio).toInt(), (h * ratio).toInt(), true)
    }
}
