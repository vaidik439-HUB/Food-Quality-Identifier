package com.foodquality.identifier.data.network

import com.foodquality.identifier.BuildConfig
import com.foodquality.identifier.data.auth.AuthRepository
import com.foodquality.identifier.data.model.AdminHealthDto
import com.foodquality.identifier.data.model.AdminSecurityEventsResponse
import com.foodquality.identifier.data.model.AdminTelemetryResponse
import com.foodquality.identifier.data.model.AnalyzeImageRequest
import com.foodquality.identifier.data.model.AnalyzeImageResponse
import com.foodquality.identifier.data.model.AssistantRequest
import com.foodquality.identifier.data.model.AssistantResponse
import com.foodquality.identifier.data.model.BarcodeLookupResponse
import com.foodquality.identifier.data.model.BarcodeVisionExtractionDto
import com.foodquality.identifier.data.model.BarcodeVisionRequest
import com.foodquality.identifier.data.model.SafetySearchRequest
import com.foodquality.identifier.data.model.SafetySearchResponse
import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import java.util.concurrent.TimeUnit

interface FoodQualityApiService {
    @POST("api/analyze")
    suspend fun analyzeFood(@Body body: AnalyzeImageRequest): Response<AnalyzeImageResponse>

    @GET("api/barcode/{code}")
    suspend fun lookupBarcode(@Path("code") code: String): Response<BarcodeLookupResponse>

    @POST("api/barcode-vision")
    suspend fun readPackageVision(@Body body: BarcodeVisionRequest): Response<BarcodeVisionExtractionDto>

    @POST("api/assistant")
    suspend fun askAssistant(@Body body: AssistantRequest): Response<AssistantResponse>

    @POST("api/safety-search")
    suspend fun searchSafety(@Body body: SafetySearchRequest): Response<SafetySearchResponse>

    @GET("api/admin/health")
    suspend fun getAdminHealth(): Response<AdminHealthDto>

    @GET("api/admin/telemetry")
    suspend fun getAdminTelemetry(): Response<AdminTelemetryResponse>

    @GET("api/admin/security-events")
    suspend fun getAdminSecurityEvents(): Response<AdminSecurityEventsResponse>
}

object ApiClient {
    fun create(authRepository: AuthRepository): FoodQualityApiService {
        val authInterceptor = Interceptor { chain ->
            val token = runBlocking { authRepository.getIdToken(false) }
            val reqBuilder = chain.request().newBuilder()
                .header("Accept", "application/json")
            if (!token.isNullOrBlank()) {
                reqBuilder.header("Authorization", "Bearer $token")
            }
            chain.proceed(reqBuilder.build())
        }

        val logger = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BASIC else HttpLoggingInterceptor.Level.NONE
        }

        val client = OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(25, TimeUnit.SECONDS)
            .writeTimeout(25, TimeUnit.SECONDS)
            .addInterceptor(authInterceptor)
            .addInterceptor(logger)
            .build()

        return Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(FoodQualityApiService::class.java)
    }
}
