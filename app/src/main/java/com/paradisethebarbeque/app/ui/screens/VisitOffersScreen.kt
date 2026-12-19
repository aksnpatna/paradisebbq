package com.paradisethebarbeque.app.ui.screens

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Directions
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.paradisethebarbeque.app.data.RestaurantData
import com.paradisethebarbeque.app.ui.components.DarkCard
import com.paradisethebarbeque.app.ui.components.PillBadge
import com.paradisethebarbeque.app.ui.components.SectionHeader
import com.paradisethebarbeque.app.ui.theme.CardBorder
import com.paradisethebarbeque.app.ui.theme.CharcoalBg
import com.paradisethebarbeque.app.ui.theme.EmberOrange
import com.paradisethebarbeque.app.ui.theme.TextMuted
import com.paradisethebarbeque.app.ui.theme.TextPrimary
import com.paradisethebarbeque.app.ui.theme.TextSecondary
import com.paradisethebarbeque.app.ui.theme.WarmGold
import com.paradisethebarbeque.app.util.AndroidIntents
import java.util.Calendar

@Composable
fun VisitOffersScreen(
    isSaved: Boolean,
    onToggleSave: () -> Unit,
    onNavigateToReserve: () -> Unit,
    onClearLocalData: () -> Unit
) {
    val context = LocalContext.current
    val todayDayOfWeek = remember { Calendar.getInstance().get(Calendar.DAY_OF_WEEK) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CharcoalBg),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 18.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            SectionHeader(
                title = "Visit Us",
                subtitle = "Fourth floor of Maheshwari Complex, right at Kankarbagh Colony More — look for the Paradise signboard above the building."
            )
        }

        // Main Info & Hours Card (matching Muse Visit Us screenshot)
        item {
            DarkCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(
                        text = RestaurantData.NAME.uppercase(),
                        style = MaterialTheme.typography.headlineSmall,
                        color = TextPrimary
                    )

                    Spacer(modifier = Modifier.height(14.dp))
                    InfoBlockLabel("ADDRESS")
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = RestaurantData.ADDRESS,
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextPrimary
                    )

                    Spacer(modifier = Modifier.height(14.dp))
                    InfoBlockLabel("PHONE")
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = RestaurantData.PHONE_DISPLAY,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = EmberOrange,
                        modifier = Modifier.clickable { AndroidIntents.dialPhone(context) }
                    )

                    Spacer(modifier = Modifier.height(14.dp))
                    InfoBlockLabel("GOOD TO KNOW")
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${RestaurantData.SERVICE_OPTIONS} · ${RestaurantData.COST_FOR_TWO} for two",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextPrimary
                    )

                    Spacer(modifier = Modifier.height(16.dp))
                    InfoBlockLabel("HOURS")
                    Spacer(modifier = Modifier.height(6.dp))
                    RestaurantData.weeklyHours.forEachIndexed { idx, day ->
                        val isToday = day.dayOfWeekCalendar == todayDayOfWeek
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 6.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = if (isToday) "${day.dayName} · today" else day.dayName,
                                color = if (isToday) EmberOrange else TextPrimary,
                                fontWeight = if (isToday) FontWeight.Bold else FontWeight.Normal,
                                fontSize = 13.sp
                            )
                            Text(
                                text = day.hours,
                                color = if (isToday) EmberOrange else TextSecondary,
                                fontWeight = if (isToday) FontWeight.Bold else FontWeight.Normal,
                                fontSize = 13.sp
                            )
                        }
                        if (idx < RestaurantData.weeklyHours.lastIndex) {
                            HorizontalDivider(color = CardBorder.copy(alpha = 0.55f))
                        }
                    }

                    Spacer(modifier = Modifier.height(18.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Button(
                            onClick = { AndroidIntents.openDirections(context) },
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = EmberOrange,
                                contentColor = Color.White
                            ),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.Directions, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Directions", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { AndroidIntents.dialPhone(context) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, EmberOrange),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = EmberOrange),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.Call, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Call us", fontWeight = FontWeight.Bold)
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = onToggleSave,
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, if (isSaved) EmberOrange else CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(
                                contentColor = if (isSaved) EmberOrange else TextPrimary
                            ),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = if (isSaved) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                                contentDescription = null,
                                modifier = Modifier.size(15.dp)
                            )
                            Spacer(modifier = Modifier.width(5.dp))
                            Text(if (isSaved) "Saved" else "Save", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                        OutlinedButton(
                            onClick = { AndroidIntents.shareRestaurant(context) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.Share, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.width(5.dp))
                            Text("Share", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.WEBSITE_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.Language, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.width(5.dp))
                            Text("Web", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }

                    Spacer(modifier = Modifier.height(16.dp))
                    InfoBlockLabel("FOLLOW & FIND US ONLINE")
                    Spacer(modifier = Modifier.height(8.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.INSTAGRAM_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Instagram", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.FACEBOOK_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Facebook", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.ZOMATO_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = WarmGold),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Zomato", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.EAZYDINER_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = WarmGold),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("EazyDiner", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        }

        // Quick Map Banner Card
        item {
            DarkCard(
                modifier = Modifier.fillMaxWidth(),
                onClick = { AndroidIntents.openDirections(context) }
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.LocationOn,
                        contentDescription = null,
                        tint = EmberOrange,
                        modifier = Modifier.size(32.dp)
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Kankarbagh Colony More, Patna", color = TextPrimary, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        Text("Near Shalimar Sweets · Tap to launch Google Maps navigation", color = TextSecondary, fontSize = 12.sp)
                    }
                }
            }
        }

        // OFFERS & HAPPY HOUR SECTION
        item {
            Spacer(modifier = Modifier.height(6.dp))
            SectionHeader(
                title = "Offers & Happy Hour",
                subtitle = "Current specials and celebration perks at Paradise - The Barbeque."
            )
        }

        items(RestaurantData.offers, key = { it.id }) { offer ->
            DarkCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    PillBadge(text = offer.badge)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(offer.title, style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(offer.description, style = MaterialTheme.typography.bodyMedium, color = TextSecondary)
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(offer.validity, style = MaterialTheme.typography.bodySmall, color = WarmGold, modifier = Modifier.weight(1f))
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Book →",
                            color = EmberOrange,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                            modifier = Modifier.clickable(onClick = onNavigateToReserve)
                        )
                    }
                }
            }
        }

        // INDIA DPDP ACT 2023 DATA PRIVACY & LEGAL DISCLAIMER
        item {
            Spacer(modifier = Modifier.height(6.dp))
            DarkCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    InfoBlockLabel("PRIVACY & LEGAL NOTICE (INDIA — DPDP ACT, 2023)")
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Details entered for reservations or orders (name, mobile, dining notes) are saved only on your device and shared directly with ${RestaurantData.NAME} via WhatsApp or Google only when you choose to proceed. We do not store personal data on external servers, sell data, or run ad trackers.",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextSecondary,
                        lineHeight = 18.sp
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Menu prices, buffet ranges, and offers are indicative and subject to availability and applicable GST/taxes. For data correction, deletion of WhatsApp booking records, or grievances under India's DPDP Act 2023, contact the Manager at ${RestaurantData.PHONE_DISPLAY}.",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextMuted,
                        lineHeight = 17.sp
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    OutlinedButton(
                        onClick = {
                            onClearLocalData()
                            Toast.makeText(
                                context,
                                "Saved bookings & preferences cleared from this device.",
                                Toast.LENGTH_SHORT
                            ).show()
                        },
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, CardBorder),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = WarmGold)
                    ) {
                        Text("Clear My Saved Device Data", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}

@Composable
private fun InfoBlockLabel(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.labelSmall,
        color = TextMuted
    )
}
