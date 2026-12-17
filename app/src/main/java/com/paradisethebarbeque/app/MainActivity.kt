package com.paradisethebarbeque.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EventSeat
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.RestaurantMenu
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.paradisethebarbeque.app.ui.components.BrandTopBar
import com.paradisethebarbeque.app.ui.components.GalleryLightboxDialog
import com.paradisethebarbeque.app.ui.screens.HomeScreen
import com.paradisethebarbeque.app.ui.screens.MenuOrderScreen
import com.paradisethebarbeque.app.ui.screens.ReserveScreen
import com.paradisethebarbeque.app.ui.screens.VisitOffersScreen
import com.paradisethebarbeque.app.ui.state.AppViewModel
import com.paradisethebarbeque.app.ui.theme.CardSurface
import com.paradisethebarbeque.app.ui.theme.CharcoalBg
import com.paradisethebarbeque.app.ui.theme.EmberOrange
import com.paradisethebarbeque.app.ui.theme.ParadiseTheme
import com.paradisethebarbeque.app.ui.theme.TextMuted
import com.paradisethebarbeque.app.util.AndroidIntents

enum class AppTab(val label: String, val icon: ImageVector) {
    HOME("Experience", Icons.Default.LocalFireDepartment),
    MENU("Menu & Order", Icons.Default.RestaurantMenu),
    RESERVE("Reserve", Icons.Default.EventSeat),
    VISIT("Visit & Offers", Icons.Default.LocationOn)
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        com.paradisethebarbeque.app.data.RestaurantData.ensureLoaded(applicationContext)
        enableEdgeToEdge()
        setContent {
            ParadiseTheme {
                ParadiseApp()
            }
        }
    }
}

@Composable
fun ParadiseApp(viewModel: AppViewModel = viewModel()) {
    val context = LocalContext.current
    val uiState by viewModel.uiState.collectAsState()
    var currentTab by rememberSaveable { mutableStateOf(AppTab.HOME) }

    Scaffold(
        containerColor = CharcoalBg,
        topBar = {
            BrandTopBar(
                isSaved = uiState.isRestaurantSaved,
                onToggleSave = viewModel::toggleSavedRestaurant,
                onShare = { AndroidIntents.shareRestaurant(context) },
                onCall = { AndroidIntents.dialPhone(context) }
            )
        },
        bottomBar = {
            NavigationBar(
                containerColor = CharcoalBg,
                tonalElevation = 0.dp
            ) {
                AppTab.entries.forEach { tab ->
                    val selected = currentTab == tab
                    NavigationBarItem(
                        selected = selected,
                        onClick = { currentTab = tab },
                        icon = {
                            if (tab == AppTab.MENU && uiState.totalCartItems > 0) {
                                BadgedBox(
                                    badge = {
                                        Badge(containerColor = EmberOrange, contentColor = Color.White) {
                                            Text("${uiState.totalCartItems}", fontSize = 10.sp)
                                        }
                                    }
                                ) {
                                    Icon(tab.icon, contentDescription = tab.label)
                                }
                            } else {
                                Icon(tab.icon, contentDescription = tab.label)
                            }
                        },
                        label = {
                            Text(
                                text = tab.label,
                                fontSize = 11.sp,
                                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                maxLines = 1
                            )
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = EmberOrange,
                            selectedTextColor = EmberOrange,
                            indicatorColor = CardSurface,
                            unselectedIconColor = TextMuted,
                            unselectedTextColor = TextMuted
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            key(uiState.dataVersion) {
                when (currentTab) {
                    AppTab.HOME -> HomeScreen(
                        cartQuantities = uiState.cartQuantities,
                        onNavigateToReserve = { currentTab = AppTab.RESERVE },
                        onNavigateToMenu = { currentTab = AppTab.MENU },
                        onAddToCart = viewModel::addToCart,
                        onOpenPhoto = viewModel::openGalleryPhoto
                    )

                    AppTab.MENU -> MenuOrderScreen(
                        uiState = uiState,
                        onSelectCategory = viewModel::selectCategory,
                        onToggleVegOnly = viewModel::toggleVegOnly,
                        onSearchChange = viewModel::updateSearchQuery,
                        onAddToCart = viewModel::addToCart,
                        onDecrementFromCart = viewModel::decrementFromCart,
                        onClearCart = viewModel::clearCart
                    )

                    AppTab.RESERVE -> ReserveScreen(
                        savedBookings = uiState.savedBookings,
                        onSaveBooking = viewModel::saveBooking,
                        onDeleteBooking = viewModel::deleteBooking
                    )

                    AppTab.VISIT -> VisitOffersScreen(
                        isSaved = uiState.isRestaurantSaved,
                        onToggleSave = viewModel::toggleSavedRestaurant,
                        onNavigateToReserve = { currentTab = AppTab.RESERVE },
                        onClearLocalData = viewModel::clearAllLocalData
                    )
                }
            }
        }
    }

    uiState.activeGalleryPhoto?.let { photo ->
        GalleryLightboxDialog(
            photo = photo,
            onDismiss = viewModel::closeGalleryPhoto
        )
    }
}
