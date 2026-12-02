package com.foodquality.identifier

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.foodquality.identifier.ui.screens.AuthScreen
import com.foodquality.identifier.ui.screens.HomeDashboardScreen
import com.foodquality.identifier.ui.screens.IngredientLabScreen
import com.foodquality.identifier.ui.screens.PantryScreen
import com.foodquality.identifier.ui.screens.ResearchCentreScreen
import com.foodquality.identifier.ui.screens.ScannerScreen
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
    NavTab("research", "Research", Icons.Outlined.MenuBook),
    NavTab("pantry", "Pantry", Icons.Outlined.Inventory2),
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            FoodQualityTheme {
                FoodQualityAppRoot()
            }
        }
    }
}

@Composable
fun FoodQualityAppRoot(mainViewModel: MainViewModel = viewModel()) {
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

    Scaffold(
        bottomBar = {
            NavigationBar {
                NAV_TABS.forEach { tab ->
                    NavigationBarItem(
                        selected = currentRoute == tab.route,
                        onClick = {
                            navController.navigate(tab.route) {
                                popUpTo("home") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(tab.icon, contentDescription = tab.label) },
                        label = { Text(tab.label) },
                    )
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
                    onNavigateToScanner = { navController.navigate("scanner") },
                    onNavigateToIngredients = { navController.navigate("ingredients") },
                    onNavigateToResearch = { navController.navigate("research") },
                    onNavigateToPantry = { navController.navigate("pantry") },
                    onOpenAuth = { showAuthScreen = true },
                )
            }
            composable("scanner") {
                ScannerScreen(
                    uiState = uiState,
                    viewModel = mainViewModel,
                    onSavedToPantry = { navController.navigate("pantry") },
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
                    onOpenAuth = { showAuthScreen = true },
                )
            }
        }
    }
}
