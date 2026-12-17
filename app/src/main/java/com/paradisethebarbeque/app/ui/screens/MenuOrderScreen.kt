package com.paradisethebarbeque.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.paradisethebarbeque.app.data.RestaurantData
import com.paradisethebarbeque.app.model.MenuCategory
import com.paradisethebarbeque.app.model.MenuItem
import com.paradisethebarbeque.app.ui.components.DarkCard
import com.paradisethebarbeque.app.ui.components.DietaryIndicator
import com.paradisethebarbeque.app.ui.components.PillBadge
import com.paradisethebarbeque.app.ui.components.SectionHeader
import com.paradisethebarbeque.app.ui.state.ParadiseUiState
import com.paradisethebarbeque.app.ui.theme.CardBorder
import com.paradisethebarbeque.app.ui.theme.CardSurface
import com.paradisethebarbeque.app.ui.theme.CardSurfaceElevated
import com.paradisethebarbeque.app.ui.theme.CharcoalBg
import com.paradisethebarbeque.app.ui.theme.CharcoalSurface
import com.paradisethebarbeque.app.ui.theme.EmberOrange
import com.paradisethebarbeque.app.ui.theme.InputSurface
import com.paradisethebarbeque.app.ui.theme.TextMuted
import com.paradisethebarbeque.app.ui.theme.TextPrimary
import com.paradisethebarbeque.app.ui.theme.TextSecondary
import com.paradisethebarbeque.app.ui.theme.VegBadgeBg
import com.paradisethebarbeque.app.ui.theme.VegBadgeText
import com.paradisethebarbeque.app.ui.theme.WarmGold
import com.paradisethebarbeque.app.ui.theme.WhatsAppGreen
import com.paradisethebarbeque.app.util.AndroidIntents

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MenuOrderScreen(
    uiState: ParadiseUiState,
    onSelectCategory: (MenuCategory) -> Unit,
    onToggleVegOnly: () -> Unit,
    onSearchChange: (String) -> Unit,
    onAddToCart: (String) -> Unit,
    onDecrementFromCart: (String) -> Unit,
    onClearCart: () -> Unit
) {
    val context = LocalContext.current
    var showCartSheet by remember { mutableStateOf(false) }

    val filteredItems = remember(uiState.selectedCategory, uiState.vegOnly, uiState.searchQuery) {
        val query = uiState.searchQuery.trim()
        RestaurantData.fullMenu.filter { item ->
            val matchesCategory = query.isNotBlank() || item.category == uiState.selectedCategory
            val matchesVeg = !uiState.vegOnly || item.isVeg
            val matchesQuery = query.isBlank() ||
                item.name.contains(query, ignoreCase = true) ||
                item.description.contains(query, ignoreCase = true)
            matchesCategory && matchesVeg && matchesQuery
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(CharcoalBg)
    ) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(
                start = 16.dp,
                end = 16.dp,
                top = 18.dp,
                bottom = if (uiState.totalCartItems > 0) 96.dp else 28.dp
            ),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SectionHeader(
                    title = "The Full Menu",
                    subtitle = "Grill, tandoor, North Indian, Chinese and biryani — most of this is included in the buffet; everything is also available à la carte for takeaway & online order."
                )
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = uiState.searchQuery,
                        onValueChange = onSearchChange,
                        placeholder = { Text("Search kebabs, biryani, paneer...", color = TextMuted, fontSize = 13.sp) },
                        leadingIcon = {
                            Icon(Icons.Default.Search, contentDescription = null, tint = TextMuted)
                        },
                        trailingIcon = {
                            if (uiState.searchQuery.isNotBlank()) {
                                IconButton(onClick = { onSearchChange("") }) {
                                    Icon(Icons.Default.Close, contentDescription = "Clear", tint = TextMuted)
                                }
                            }
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = EmberOrange,
                            unfocusedBorderColor = CardBorder,
                            focusedContainerColor = InputSurface,
                            unfocusedContainerColor = InputSurface,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        ),
                        modifier = Modifier.weight(1f)
                    )
                    FilterChip(
                        selected = uiState.vegOnly,
                        onClick = onToggleVegOnly,
                        label = { Text("Veg", fontSize = 12.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = CardSurface,
                            labelColor = TextSecondary,
                            selectedContainerColor = VegBadgeBg,
                            selectedLabelColor = VegBadgeText
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = uiState.vegOnly,
                            borderColor = CardBorder,
                            selectedBorderColor = VegBadgeText
                        )
                    )
                }
            }

            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(MenuCategory.entries) { category ->
                        val selected = uiState.selectedCategory == category && uiState.searchQuery.isBlank()
                        Surface(
                            color = if (selected) EmberOrange else CardSurface,
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, if (selected) EmberOrange else CardBorder),
                            modifier = Modifier.clickable {
                                if (uiState.searchQuery.isNotBlank()) onSearchChange("")
                                onSelectCategory(category)
                            }
                        ) {
                            Text(
                                text = category.label,
                                color = if (selected) Color.White else TextSecondary,
                                fontSize = 13.sp,
                                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp)
                            )
                        }
                    }
                }
            }

            if (filteredItems.isEmpty()) {
                item {
                    DarkCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text("No dishes match your filter", style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                            Spacer(modifier = Modifier.height(6.dp))
                            Text("Try clearing your search or turning off Veg Only.", style = MaterialTheme.typography.bodySmall, color = TextSecondary)
                        }
                    }
                }
            } else {
                items(filteredItems, key = { it.id }) { item ->
                    val qty = uiState.cartQuantities[item.id] ?: 0
                    MenuDishRow(
                        item = item,
                        qty = qty,
                        onAdd = { onAddToCart(item.id) },
                        onDecrement = { onDecrementFromCart(item.id) }
                    )
                }
            }

            item {
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "The buffet spread rotates daily, so a dish or two may differ on the day. For today's spread, à la carte prices or allergen questions, tap to call ${RestaurantData.PHONE_DISPLAY}.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextMuted,
                    modifier = Modifier.clickable { AndroidIntents.dialPhone(context) }
                )
            }
        }

        // Sticky Floating Cart Bar
        if (uiState.totalCartItems > 0) {
            Surface(
                color = EmberOrange,
                shape = RoundedCornerShape(16.dp),
                shadowElevation = 8.dp,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp)
                    .clickable { showCartSheet = true }
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 13.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.ShoppingBag,
                            contentDescription = null,
                            tint = Color.White,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column {
                            Text(
                                text = "${uiState.totalCartItems} item${if (uiState.totalCartItems > 1) "s" else ""} · ₹${uiState.cartSubtotalInr}",
                                color = Color.White,
                                fontWeight = FontWeight.Black,
                                fontSize = 14.sp
                            )
                            Text(
                                text = "Tap to review & order via WhatsApp",
                                color = Color.White.copy(alpha = 0.88f),
                                fontSize = 11.sp
                            )
                        }
                    }
                    Text(
                        text = "View Cart →",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                }
            }
        }
    }

    if (showCartSheet) {
        ModalBottomSheet(
            onDismissRequest = { showCartSheet = false },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = CharcoalSurface,
            contentColor = TextPrimary
        ) {
            CartCheckoutSheet(
                uiState = uiState,
                onAdd = onAddToCart,
                onDecrement = onDecrementFromCart,
                onClear = {
                    onClearCart()
                    showCartSheet = false
                },
                onClose = { showCartSheet = false }
            )
        }
    }
}

@Composable
private fun MenuDishRow(
    item: MenuItem,
    qty: Int,
    onAdd: () -> Unit,
    onDecrement: () -> Unit
) {
    DarkCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DietaryIndicator(isVeg = item.isVeg)
                    Text(
                        text = item.name,
                        style = MaterialTheme.typography.titleMedium,
                        color = TextPrimary
                    )
                }
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = item.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = TextSecondary
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "₹${item.priceInr}",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = WarmGold
                    )
                    if (item.includedInBuffet) {
                        PillBadge(text = "In Buffet")
                    }
                    if (item.badge != null) {
                        PillBadge(text = item.badge)
                    }
                }
            }

            Spacer(modifier = Modifier.width(12.dp))

            if (qty == 0) {
                OutlinedButton(
                    onClick = onAdd,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, EmberOrange),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = EmberOrange),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                    modifier = Modifier.height(34.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(modifier = Modifier.width(3.dp))
                    Text("Add", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            } else {
                Surface(
                    color = CardSurfaceElevated,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, EmberOrange)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = onDecrement, modifier = Modifier.size(32.dp)) {
                            Icon(Icons.Default.Remove, contentDescription = "Remove", tint = EmberOrange, modifier = Modifier.size(16.dp))
                        }
                        Text(
                            text = "$qty",
                            color = TextPrimary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                            modifier = Modifier.padding(horizontal = 4.dp)
                        )
                        IconButton(onClick = onAdd, modifier = Modifier.size(32.dp)) {
                            Icon(Icons.Default.Add, contentDescription = "Add", tint = EmberOrange, modifier = Modifier.size(16.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CartCheckoutSheet(
    uiState: ParadiseUiState,
    onAdd: (String) -> Unit,
    onDecrement: (String) -> Unit,
    onClear: () -> Unit,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    var orderType by remember { mutableStateOf("Delivery") }
    var customerName by remember { mutableStateOf("") }
    var addressOrNote by remember { mutableStateOf("") }
    val cartItems = uiState.cartItemsList()

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 18.dp, vertical = 8.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("YOUR ORDER", style = MaterialTheme.typography.headlineSmall, color = TextPrimary)
            Text(
                text = "Clear",
                color = EmberOrange,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.clickable(onClick = onClear)
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("Delivery", "Takeaway / Pickup").forEach { mode ->
                val selected = orderType == mode
                Surface(
                    color = if (selected) EmberOrange else CardSurface,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, if (selected) EmberOrange else CardBorder),
                    modifier = Modifier.clickable { orderType = mode }
                ) {
                    Text(
                        text = mode,
                        color = if (selected) Color.White else TextSecondary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        cartItems.forEach { (item, qty) ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    DietaryIndicator(isVeg = item.isVeg)
                    Spacer(modifier = Modifier.width(8.dp))
                    Column {
                        Text(item.name, color = TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Text("₹${item.priceInr} × $qty = ₹${item.priceInr * qty}", color = TextSecondary, fontSize = 12.sp)
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { onDecrement(item.id) }, modifier = Modifier.size(30.dp)) {
                        Icon(Icons.Default.Remove, contentDescription = null, tint = EmberOrange, modifier = Modifier.size(16.dp))
                    }
                    Text("$qty", color = TextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    IconButton(onClick = { onAdd(item.id) }, modifier = Modifier.size(30.dp)) {
                        Icon(Icons.Default.Add, contentDescription = null, tint = EmberOrange, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(10.dp))
        HorizontalDivider(color = CardBorder)
        Spacer(modifier = Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("Estimated Subtotal", color = TextSecondary, fontWeight = FontWeight.SemiBold)
            Text("₹${uiState.cartSubtotalInr}", color = WarmGold, fontWeight = FontWeight.Black, fontSize = 18.sp)
        }

        Spacer(modifier = Modifier.height(12.dp))

        OutlinedTextField(
            value = customerName,
            onValueChange = { customerName = it },
            label = { Text("Your name", color = TextMuted) },
            singleLine = true,
            shape = RoundedCornerShape(12.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = EmberOrange,
                unfocusedBorderColor = CardBorder,
                focusedContainerColor = InputSurface,
                unfocusedContainerColor = InputSurface,
                focusedTextColor = TextPrimary,
                unfocusedTextColor = TextPrimary
            ),
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(8.dp))
        OutlinedTextField(
            value = addressOrNote,
            onValueChange = { addressOrNote = it },
            label = {
                Text(
                    if (orderType == "Delivery") "Delivery address (Kankarbagh / Patna)" else "Pickup time or spice notes",
                    color = TextMuted
                )
            },
            shape = RoundedCornerShape(12.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = EmberOrange,
                unfocusedBorderColor = CardBorder,
                focusedContainerColor = InputSurface,
                unfocusedContainerColor = InputSurface,
                focusedTextColor = TextPrimary,
                unfocusedTextColor = TextPrimary
            ),
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(16.dp))

        Button(
            onClick = {
                val message = buildString {
                    appendLine("Hello Paradise - The Barbeque! I'd like to place an *$orderType* order:")
                    appendLine()
                    cartItems.forEach { (item, qty) ->
                        appendLine("• ${item.name} × $qty (₹${item.priceInr * qty})")
                    }
                    appendLine()
                    appendLine("Estimated Subtotal: ₹${uiState.cartSubtotalInr}")
                    if (customerName.isNotBlank()) appendLine("Name: ${customerName.trim()}")
                    if (addressOrNote.isNotBlank()) appendLine("Details: ${addressOrNote.trim()}")
                }
                AndroidIntents.openWhatsApp(context, message)
                onClose()
            },
            shape = RoundedCornerShape(50),
            colors = ButtonDefaults.buttonColors(
                containerColor = WhatsAppGreen,
                contentColor = Color.White
            ),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Text("Send Order on WhatsApp", fontWeight = FontWeight.Bold, fontSize = 15.sp)
        }

        Spacer(modifier = Modifier.height(8.dp))

        OutlinedButton(
            onClick = { AndroidIntents.dialPhone(context) },
            shape = RoundedCornerShape(50),
            border = BorderStroke(1.dp, EmberOrange),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = EmberOrange),
            modifier = Modifier
                .fillMaxWidth()
                .height(44.dp)
        ) {
            Icon(Icons.Default.Call, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("Call ${RestaurantData.PHONE_DISPLAY} to Order", fontWeight = FontWeight.Bold)
        }

        Spacer(modifier = Modifier.height(22.dp))
    }
}
