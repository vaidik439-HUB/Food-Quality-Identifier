package com.foodquality.identifier

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Apps
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.foodquality.identifier.ui.screens.AdminScreen
import com.foodquality.identifier.ui.screens.AnalyticsScreen
import com.foodquality.identifier.ui.screens.AuthScreen
import com.foodquality.identifier.ui.screens.HistoryScreen
import com.foodquality.identifier.ui.screens.HomeDashboardScreen
import com.foodquality.identifier.ui.screens.IngredientLabScreen
import com.foodquality.identifier.ui.screens.MoreHubScreen
import com.foodquality.identifier.ui.screens.PantryScreen
import com.foodquality.identifier.ui.screens.ProfileScreen
import com.foodquality.identifier.ui.screens.ResearchCentreScreen
import com.foodquality.identifier.ui.screens.ScannerScreen
import com.foodquality.identifier.ui.screens.SettingsScreen
import com.foodquality.identifier.ui.theme.FoodQualityTheme
import com.foodquality.identifier.ui.viewmodel.MainViewModel

private data class NavTab(
    val route: String,
    val label: String,
    val icon: ImageVector,
)

private val NAV_TABS = listOf(
    NavTab("home", "Home", Icons.Outlined.Home),
    NavTab("scanner", "Scan", Icons.Outlined.QrCodeScanner),
    NavTab("ingredients", "Lab", Icons.Outlined.Science),
    NavTab("pantry", "Pantry", Icons.Outlined.Inventory2),
    NavTab("more", "More", Icons.Outlined.Apps),
)

private val MORE_ROUTES = setOf("more", "analytics", "research", "history", "profile", "settings", "admin")

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val vm: MainViewModel = viewModel()
            val uiState by vm.uiState.collectAsState()
            val darkTheme = when (uiState.preferences.themeMode) {
                "dark" -> true
                "light" -> false
                else -> isSystemInDarkTheme()
            }
            FoodQualityTheme(darkTheme = darkTheme) {
                FoodQualityAppRoot(mainViewModel = vm)
            }
        }
    }
}

@Composable
fun FoodQualityAppRoot(mainViewModel: MainViewModel) {
    val uiState by mainViewModel.uiState.collectAsState()
    val navController = rememberNavController()
    var showAuthScreen by remember { mutableStateOf(false) }

    val shouldGateAuth = showAuthScreen || (uiState.user == null && !uiState.isGuestMode)

    if (shouldGateAuth) {
        AuthScreen(
            uiState = uiState,
            onSignIn = { email, pwd ->
                mainViewModel.signIn(email, pwd)
                showAuthScreen = false
            },
            onRegister = { name, email, pwd ->
                mainViewModel.register(name, email, pwd)
            },
            onSendPasswordReset = { email ->
                mainViewModel.sendPasswordReset(email)
            },
            onReloadVerification = {
                mainViewModel.reloadVerification()
                showAuthScreen = false
            },
            onContinueAsGuest = {
                mainViewModel.enableGuestMode()
                showAuthScreen = false
            },
        )
        return
    }

    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: "home"

    fun navigateSingleTop(route: String) {
        navController.navigate(route) {
            popUpTo("home") { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                androidx.compose.foundation.layout.Column {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Food Quality Identifier",
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Row {
                            IconButton(onClick = { navigateSingleTop("profile") }) {
                                Icon(Icons.Outlined.Person, contentDescription = "Profile")
                            }
                            IconButton(onClick = { navigateSingleTop("settings") }) {
                                Icon(Icons.Outlined.Settings, contentDescription = "Settings")
                            }
                        }
                    }
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                }
            }
        },
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                androidx.compose.foundation.layout.Column {
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                    NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                        NAV_TABS.forEach { tab ->
                            val isSelected = if (tab.route == "more") {
                                currentRoute in MORE_ROUTES
                            } else {
                                currentRoute == tab.route
                            }
                            NavigationBarItem(
                                selected = isSelected,
                                onClick = { navigateSingleTop(tab.route) },
                                icon = { Icon(tab.icon, contentDescription = tab.label) },
                                label = { Text(tab.label) },
                            )
                        }
                    }
                }
            }
        },
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = "home",
            modifier = Modifier.padding(innerPadding),
        ) {
            composable("home") {
                HomeDashboardScreen(
                    uiState = uiState,
                    onNavigateToScanner = { navigateSingleTop("scanner") },
                    onNavigateToIngredients = { navigateSingleTop("ingredients") },
                    onNavigateToResearch = { navigateSingleTop("research") },
                    onNavigateToPantry = { navigateSingleTop("pantry") },
                    onNavigateToAnalytics = { navigateSingleTop("analytics") },
                    onNavigateToHistory = { navigateSingleTop("history") },
                    onOpenAuth = { showAuthScreen = true },
                )
            }
            composable("scanner") {
                ScannerScreen(
                    uiState = uiState,
                    viewModel = mainViewModel,
                    onSavedToPantry = { navigateSingleTop("pantry") },
                )
            }
            composable("ingredients") {
                IngredientLabScreen()
            }
            composable("research") {
                ResearchCentreScreen(dossiers = mainViewModel.researchDossiers)
            }
            composable("pantry") {
                PantryScreen(
                    uiState = uiState,
                    viewModel = mainViewModel,
                    onNavigateToHistory = { navigateSingleTop("history") },
                    onOpenAuth = { showAuthScreen = true },
                )
            }
            composable("more") {
                MoreHubScreen(
                    uiState = uiState,
                    onNavigate = { route -> navigateSingleTop(route) },
                )
            }
            composable("analytics") {
                AnalyticsScreen(uiState = uiState)
            }
            composable("history") {
                HistoryScreen(uiState = uiState, viewModel = mainViewModel)
            }
            composable("profile") {
                ProfileScreen(
                    uiState = uiState,
                    viewModel = mainViewModel,
                    onNavigateToSettings = { navigateSingleTop("settings") },
                    onNavigateToAdmin = { navigateSingleTop("admin") },
                    onNavigateToPantry = { navigateSingleTop("pantry") },
                    onNavigateToHistory = { navigateSingleTop("history") },
                    onOpenAuth = { showAuthScreen = true },
                )
            }
            composable("settings") {
                SettingsScreen(
                    uiState = uiState,
                    viewModel = mainViewModel,
                    onNavigateToProfile = { navigateSingleTop("profile") },
                )
            }
            composable("admin") {
                AdminScreen(uiState = uiState, viewModel = mainViewModel)
            }
        }
    }
}
