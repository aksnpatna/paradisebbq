package com.paradisethebarbeque.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Fireplace
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Restaurant
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.paradisethebarbeque.app.R
import com.paradisethebarbeque.app.data.RestaurantData
import com.paradisethebarbeque.app.model.BuffetPackage
import com.paradisethebarbeque.app.model.GalleryPhoto
import com.paradisethebarbeque.app.model.MenuItem
import com.paradisethebarbeque.app.ui.components.DarkCard
import com.paradisethebarbeque.app.ui.components.DietaryIndicator
import com.paradisethebarbeque.app.ui.components.PillBadge
import com.paradisethebarbeque.app.ui.components.SectionHeader
import com.paradisethebarbeque.app.ui.theme.CardBorder
import com.paradisethebarbeque.app.ui.theme.CardSurface
import com.paradisethebarbeque.app.ui.theme.CharcoalBg
import com.paradisethebarbeque.app.ui.theme.CharcoalSurface
import com.paradisethebarbeque.app.ui.theme.EmberOrange
import com.paradisethebarbeque.app.ui.theme.NonVegBadgeBg
import com.paradisethebarbeque.app.ui.theme.NonVegBadgeText
import com.paradisethebarbeque.app.ui.theme.OpenNowGreen
import com.paradisethebarbeque.app.ui.theme.TextMuted
import com.paradisethebarbeque.app.ui.theme.TextPrimary
import com.paradisethebarbeque.app.ui.theme.TextSecondary
import com.paradisethebarbeque.app.ui.theme.VegBadgeBg
import com.paradisethebarbeque.app.ui.theme.VegBadgeText
import com.paradisethebarbeque.app.ui.theme.WarmGold
import com.paradisethebarbeque.app.util.AndroidIntents

@Composable
fun HomeScreen(
    cartQuantities: Map<String, Int>,
    onNavigateToReserve: () -> Unit,
    onNavigateToMenu: () -> Unit,
    onAddToCart: (String) -> Unit,
    onOpenPhoto: (GalleryPhoto) -> Unit
) {
    val context = LocalContext.current

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CharcoalBg),
        contentPadding = PaddingValues(bottom = 28.dp)
    ) {
        // 1. HERO SECTION
        item {
            HeroSection(
                onReserveClick = onNavigateToReserve,
                onMenuClick = onNavigateToMenu,
                onDirectionsClick = { AndroidIntents.openDirections(context) }
            )
        }

        // 2. THE LIVE-GRILL EXPERIENCE
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(CharcoalSurface)
                    .padding(horizontal = 16.dp, vertical = 24.dp)
            ) {
                SectionHeader(
                    title = "The Live-Grill Experience",
                    subtitle = "Every table gets its own grill. Skewers arrive half-cooked from the tandoor — you finish them over the coals exactly how you like them, while the buffet keeps the rest coming."
                )
                Spacer(modifier = Modifier.height(16.dp))
                Image(
                    painter = painterResource(id = R.drawable.dining_interior),
                    contentDescription = "Paradise dining room",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(210.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .border(1.dp, CardBorder, RoundedCornerShape(16.dp))
                        .clickable { onOpenPhoto(RestaurantData.galleryPhotos.first()) }
                )
                Spacer(modifier = Modifier.height(18.dp))
                ExperienceRow(
                    icon = Icons.Default.LocalFireDepartment,
                    title = "Grill it yourself",
                    body = "Paneer, chicken, fish and veg skewers on a live charcoal grill set into your table — baste, turn and char them your way."
                )
                Spacer(modifier = Modifier.height(14.dp))
                ExperienceRow(
                    icon = Icons.Default.Restaurant,
                    title = "Unlimited buffet",
                    body = "Starters, mains, biryani, Chinese, salads, breads and desserts — separate veg and non-veg spreads, refilled through the evening."
                )
                Spacer(modifier = Modifier.height(14.dp))
                ExperienceRow(
                    icon = Icons.Default.Fireplace,
                    title = "Fireplace corner",
                    body = "A cosy fireplace seating area for family dinners, birthdays and long, slow evenings in Kankarbagh."
                )
            }
        }

        // 3. ALL-YOU-CAN-EAT BUFFET
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(CharcoalBg)
                    .padding(horizontal = 16.dp, vertical = 24.dp)
            ) {
                SectionHeader(
                    title = "All-You-Can-Eat Buffet",
                    subtitle = "One price, the whole spread — live-grill starters served at your table, then the buffet counters for mains and desserts."
                )
                Spacer(modifier = Modifier.height(16.dp))
                RestaurantData.buffetPackages.forEachIndexed { idx, pkg ->
                    BuffetPackageCard(pkg = pkg, onReserveClick = onNavigateToReserve)
                    if (idx == 0) Spacer(modifier = Modifier.height(14.dp))
                }
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = "Buffet pricing is indicative (${RestaurantData.COST_FOR_TWO} for two). Kids' pricing, happy-hour offers and the day's exact spread — tap to call ${RestaurantData.PHONE_DISPLAY}.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextMuted,
                    modifier = Modifier.clickable { AndroidIntents.dialPhone(context) }
                )
            }
        }

        // 4. SIGNATURES FROM THE GRILL
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(CharcoalSurface)
                    .padding(vertical = 24.dp)
            ) {
                SectionHeader(
                    title = "Signatures from the Grill",
                    subtitle = "The plates Kankarbagh keeps coming back for — all part of the buffet, and on the à la carte menu too.",
                    modifier = Modifier.padding(horizontal = 16.dp)
                )
                Spacer(modifier = Modifier.height(16.dp))
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    items(RestaurantData.signatureDishes, key = { it.id }) { dish ->
                        val qty = cartQuantities[dish.id] ?: 0
                        SignatureDishCard(
                            dish = dish,
                            qtyInCart = qty,
                            onAddClick = { onAddToCart(dish.id) }
                        )
                    }
                }
            }
        }

        // 5. INSIDE PARADISE GALLERY
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(CharcoalBg)
                    .padding(horizontal = 16.dp, vertical = 24.dp)
            ) {
                SectionHeader(
                    title = "Inside Paradise",
                    subtitle = "The dining room, the buffet counters and the grill on Kankarbagh Colony More — tap any photo to view it larger."
                )
                Spacer(modifier = Modifier.height(16.dp))
                val rows = RestaurantData.galleryPhotos.chunked(2)
                rows.forEach { rowPhotos ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        rowPhotos.forEach { photo ->
                            GalleryTile(
                                photo = photo,
                                modifier = Modifier.weight(1f),
                                onClick = { onOpenPhoto(photo) }
                            )
                        }
                        if (rowPhotos.size == 1) {
                            Spacer(modifier = Modifier.weight(1f))
                        }
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                }
            }
        }

        // 6. WHAT PATNA SAYS (REVIEWS)
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(CharcoalSurface)
                    .padding(horizontal = 16.dp, vertical = 24.dp)
            ) {
                SectionHeader(title = "What Patna Says")
                Spacer(modifier = Modifier.height(16.dp))
                DarkCard(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = RestaurantData.RATING,
                            fontSize = 44.sp,
                            fontWeight = FontWeight.Black,
                            color = TextPrimary
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            repeat(5) {
                                Icon(
                                    imageVector = Icons.Default.Star,
                                    contentDescription = null,
                                    tint = WarmGold,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "${RestaurantData.REVIEW_COUNT} reviews on Google",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextSecondary
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.GOOGLE_REVIEWS_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, EmberOrange),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = EmberOrange)
                        ) {
                            Text("Read them on Google", fontWeight = FontWeight.Bold)
                        }
                    }
                }
                Spacer(modifier = Modifier.height(12.dp))
                RestaurantData.reviewHighlights.forEach { review ->
                    DarkCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(
                                text = review.title,
                                style = MaterialTheme.typography.titleMedium,
                                color = TextPrimary
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = review.body,
                                style = MaterialTheme.typography.bodyMedium,
                                color = TextSecondary
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                }
            }
        }
    }
}

@Composable
private fun HeroSection(
    onReserveClick: () -> Unit,
    onMenuClick: () -> Unit,
    onDirectionsClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(500.dp)
    ) {
        Image(
            painter = painterResource(id = R.drawable.hero_grill),
            contentDescription = "Live charcoal grill skewers",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            CharcoalBg.copy(alpha = 0.55f),
                            CharcoalBg.copy(alpha = 0.80f),
                            CharcoalBg
                        )
                    )
                )
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.Bottom
        ) {
            // Rating pill
            Surface(
                color = CharcoalBg.copy(alpha = 0.78f),
                shape = RoundedCornerShape(50),
                border = BorderStroke(1.dp, WarmGold.copy(alpha = 0.45f))
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        color = WarmGold,
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Text(
                            text = RestaurantData.RATING,
                            color = CharcoalBg,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Black,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(6.dp))
                    repeat(5) {
                        Icon(
                            imageVector = Icons.Default.Star,
                            contentDescription = null,
                            tint = WarmGold,
                            modifier = Modifier.size(13.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "${RestaurantData.REVIEW_COUNT} Google reviews",
                        fontSize = 12.sp,
                        color = TextPrimary,
                        fontWeight = FontWeight.Medium
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Headline
            Text(
                text = buildAnnotatedString {
                    withStyle(SpanStyle(color = TextPrimary)) {
                        append("KEBABS GRILLED\nLIVE, ")
                    }
                    withStyle(SpanStyle(color = EmberOrange)) {
                        append("RIGHT AT YOUR\nTABLE")
                    }
                },
                style = MaterialTheme.typography.displayLarge
            )

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = "Patna's all-you-can-eat barbeque house in Kankarbagh — skewers sizzling on your own tabletop grill, a full buffet of North Indian, Chinese and biryani, and desserts to finish.",
                style = MaterialTheme.typography.bodyMedium,
                color = TextPrimary.copy(alpha = 0.88f)
            )

            Spacer(modifier = Modifier.height(12.dp))

            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(OpenNowGreen)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Open daily · 10:00 AM – 11:30 PM · Kitchen & buffet all day",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextPrimary
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Button(
                    onClick = onReserveClick,
                    shape = RoundedCornerShape(50),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = EmberOrange,
                        contentColor = Color.White
                    ),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                    modifier = Modifier.weight(1.1f)
                ) {
                    Text("Reserve a Table", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                }
                OutlinedButton(
                    onClick = onMenuClick,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, TextPrimary.copy(alpha = 0.45f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                    modifier = Modifier.weight(0.9f)
                ) {
                    Text("See Menu", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
                OutlinedButton(
                    onClick = onDirectionsClick,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, TextPrimary.copy(alpha = 0.45f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp)
                ) {
                    Text("Map", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
            }

            Spacer(modifier = Modifier.height(18.dp))
            HorizontalDivider(color = CardBorder.copy(alpha = 0.8f))
            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                HeroMetaCol(label = "BUFFET", value = "All you can eat")
                HeroMetaCol(label = "FOR TWO", value = RestaurantData.COST_FOR_TWO)
                HeroMetaCol(label = "ALSO HERE", value = "Happy-hour · Fireplace")
            }
        }
    }
}

@Composable
private fun HeroMetaCol(label: String, value: String) {
    Column {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = TextMuted
        )
        Spacer(modifier = Modifier.height(2.dp))
        Text(
            text = value,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            color = TextPrimary
        )
    }
}

@Composable
private fun ExperienceRow(
    icon: ImageVector,
    title: String,
    body: String
) {
    Row(verticalAlignment = Alignment.Top) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(EmberOrange.copy(alpha = 0.16f))
                .border(1.dp, EmberOrange.copy(alpha = 0.35f), RoundedCornerShape(10.dp)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = EmberOrange,
                modifier = Modifier.size(20.dp)
            )
        }
        Spacer(modifier = Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = TextPrimary
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = body,
                style = MaterialTheme.typography.bodyMedium,
                color = TextSecondary
            )
        }
    }
}

@Composable
private fun BuffetPackageCard(
    pkg: BuffetPackage,
    onReserveClick: () -> Unit
) {
    DarkCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(18.dp)) {
            PillBadge(
                text = pkg.tag,
                backgroundColor = if (pkg.isVeg) VegBadgeBg else NonVegBadgeBg,
                textColor = if (pkg.isVeg) VegBadgeText else NonVegBadgeText
            )
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = pkg.title,
                style = MaterialTheme.typography.headlineSmall,
                color = TextPrimary
            )
            Spacer(modifier = Modifier.height(4.dp))
            Row(verticalAlignment = Alignment.Bottom) {
                Text(
                    text = pkg.priceRange,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Black,
                    color = WarmGold
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "per person, approx.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextSecondary,
                    modifier = Modifier.padding(bottom = 4.dp)
                )
            }
            Spacer(modifier = Modifier.height(12.dp))
            pkg.highlights.forEach { bullet ->
                Row(
                    modifier = Modifier.padding(vertical = 3.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Box(
                        modifier = Modifier
                            .padding(top = 7.dp)
                            .size(6.dp)
                            .clip(CircleShape)
                            .background(EmberOrange)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        text = bullet,
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextPrimary.copy(alpha = 0.9f)
                    )
                }
            }
            Spacer(modifier = Modifier.height(14.dp))
            OutlinedButton(
                onClick = onReserveClick,
                shape = RoundedCornerShape(50),
                border = BorderStroke(1.dp, EmberOrange.copy(alpha = 0.7f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = EmberOrange),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Book ${pkg.tag.lowercase().replaceFirstChar { it.uppercase() }} Table", fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun SignatureDishCard(
    dish: MenuItem,
    qtyInCart: Int,
    onAddClick: () -> Unit
) {
    DarkCard(modifier = Modifier.width(250.dp)) {
        Column {
            if (dish.imageRes != null) {
                Image(
                    painter = painterResource(id = dish.imageRes),
                    contentDescription = dish.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(150.dp)
                )
            }
            Column(modifier = Modifier.padding(14.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DietaryIndicator(isVeg = dish.isVeg)
                    Text(
                        text = dish.name.uppercase(),
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 14.sp,
                        color = TextPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f)
                    )
                }
                if (dish.badge != null) {
                    Spacer(modifier = Modifier.height(6.dp))
                    PillBadge(text = dish.badge)
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = dish.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = TextSecondary,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "₹${dish.priceInr}",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = WarmGold
                    )
                    Button(
                        onClick = onAddClick,
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = EmberOrange,
                            contentColor = Color.White
                        ),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                        modifier = Modifier.height(32.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Add,
                            contentDescription = "Add",
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = if (qtyInCart > 0) "Added ($qtyInCart)" else "Order",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun GalleryTile(
    photo: GalleryPhoto,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Box(
        modifier = modifier
            .aspectRatio(1.15f)
            .clip(RoundedCornerShape(14.dp))
            .border(1.dp, CardBorder, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
    ) {
        Image(
            painter = painterResource(id = photo.imageRes),
            contentDescription = photo.caption,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color.Transparent, Color.Black.copy(alpha = 0.78f)),
                        startY = 120f
                    )
                )
        )
        Text(
            text = photo.caption,
            color = Color.White,
            fontSize = 12.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(10.dp)
        )
    }
}
