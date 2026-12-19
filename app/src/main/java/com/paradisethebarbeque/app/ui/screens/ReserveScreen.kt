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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.EventAvailable
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.paradisethebarbeque.app.data.RestaurantData
import com.paradisethebarbeque.app.model.SavedBooking
import com.paradisethebarbeque.app.ui.components.DarkCard
import com.paradisethebarbeque.app.ui.components.PillBadge
import com.paradisethebarbeque.app.ui.components.SectionHeader
import com.paradisethebarbeque.app.ui.theme.CardBorder
import com.paradisethebarbeque.app.ui.theme.CardSurface
import com.paradisethebarbeque.app.ui.theme.CharcoalBg
import com.paradisethebarbeque.app.ui.theme.EmberOrange
import com.paradisethebarbeque.app.ui.theme.InputSurface
import com.paradisethebarbeque.app.ui.theme.TextMuted
import com.paradisethebarbeque.app.ui.theme.TextPrimary
import com.paradisethebarbeque.app.ui.theme.TextSecondary
import com.paradisethebarbeque.app.ui.theme.WarmGold
import com.paradisethebarbeque.app.ui.theme.WhatsAppGreen
import com.paradisethebarbeque.app.util.AndroidIntents
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

@Composable
fun ReserveScreen(
    savedBookings: List<SavedBooking>,
    onSaveBooking: (
        guestName: String,
        mobile: String,
        date: String,
        time: String,
        guests: String,
        occasion: String,
        buffetPreference: String,
        notes: String
    ) -> SavedBooking,
    onDeleteBooking: (String) -> Unit
) {
    val context = LocalContext.current
    val dateFormat = remember { SimpleDateFormat("EEE, dd MMM yyyy", Locale.getDefault()) }
    val todayLabel = remember { dateFormat.format(Calendar.getInstance().time) }
    val tomorrowLabel = remember {
        Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, 1) }.let { dateFormat.format(it.time) }
    }
    val dayAfterLabel = remember {
        Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, 2) }.let { dateFormat.format(it.time) }
    }

    var guestName by remember { mutableStateOf("") }
    var mobile by remember { mutableStateOf("") }
    var selectedDate by remember { mutableStateOf(todayLabel) }
    var selectedTime by remember { mutableStateOf(RestaurantData.timeSlots[4]) }
    var selectedGuests by remember { mutableStateOf(RestaurantData.guestOptions[1]) }
    var selectedBuffet by remember { mutableStateOf(RestaurantData.buffetPreferences[0]) }
    var selectedOccasion by remember { mutableStateOf(RestaurantData.occasionOptions[0]) }
    var notes by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CharcoalBg),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 18.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            SectionHeader(
                title = "Reserve a Table",
                subtitle = "Tell us when, and we'll keep the grill warm. Weekends and birthday dinners fill up fast — booking a day ahead helps."
            )
        }

        // HOW BOOKING WORKS card (matching Muse screenshot)
        item {
            DarkCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "HOW BOOKING WORKS",
                        style = MaterialTheme.typography.titleMedium,
                        color = TextPrimary
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Fill the form below and it opens WhatsApp with your booking written out — just press send there, and the restaurant confirms on the same thread. Prefer to talk or book via Google?",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextSecondary
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = { AndroidIntents.dialPhone(context) },
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = EmberOrange,
                                contentColor = Color.White
                            ),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.Call, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Call Now", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        }
                        Button(
                            onClick = {
                                AndroidIntents.openWhatsApp(
                                    context,
                                    "Hi Paradise - The Barbeque, I'd like to enquire about a table reservation."
                                )
                            },
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = WhatsAppGreen,
                                contentColor = Color.White
                            ),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("WhatsApp", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = { AndroidIntents.openUrl(context, RestaurantData.GOOGLE_RESERVE_URL) },
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, WarmGold.copy(alpha = 0.6f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = WarmGold),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.EventAvailable, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Reserve via Google", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        Spacer(modifier = Modifier.width(4.dp))
                        Icon(Icons.Default.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.EAZYDINER_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("EazyDiner", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            Spacer(modifier = Modifier.width(4.dp))
                            Icon(Icons.Default.OpenInNew, contentDescription = null, modifier = Modifier.size(13.dp))
                        }
                        OutlinedButton(
                            onClick = { AndroidIntents.openUrl(context, RestaurantData.ZOMATO_URL) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, CardBorder),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Zomato", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            Spacer(modifier = Modifier.width(4.dp))
                            Icon(Icons.Default.OpenInNew, contentDescription = null, modifier = Modifier.size(13.dp))
                        }
                    }
                }
            }
        }

        // BOOKING FORM
        item {
            DarkCard(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    val fieldColors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = EmberOrange,
                        unfocusedBorderColor = CardBorder,
                        focusedContainerColor = InputSurface,
                        unfocusedContainerColor = InputSurface,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    )

                    OutlinedTextField(
                        value = guestName,
                        onValueChange = { guestName = it },
                        label = { Text("Your name", color = TextMuted) },
                        placeholder = { Text("e.g. Priya Sharma", color = TextMuted) },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = mobile,
                        onValueChange = { mobile = it.filter { ch -> ch.isDigit() || ch == '+' }.take(13) },
                        label = { Text("Mobile number", color = TextMuted) },
                        placeholder = { Text("10-digit mobile", color = TextMuted) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    // Date selector
                    FormSectionLabel("Date")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(
                            listOf(
                                "Today" to todayLabel,
                                "Tomorrow" to tomorrowLabel,
                                "Day After" to dayAfterLabel
                            )
                        ) { (shortLabel, fullDate) ->
                            SelectablePill(
                                label = "$shortLabel (${fullDate.substringBefore(",")})",
                                selected = selectedDate == fullDate,
                                onClick = { selectedDate = fullDate }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = selectedDate,
                        onValueChange = { selectedDate = it },
                        label = { Text("Selected date (editable)", color = TextMuted) },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    // Time selector
                    FormSectionLabel("Time")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(RestaurantData.timeSlots) { slot ->
                            SelectablePill(
                                label = slot,
                                selected = selectedTime == slot,
                                onClick = { selectedTime = slot }
                            )
                        }
                    }

                    // Guests selector
                    FormSectionLabel("Guests")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(RestaurantData.guestOptions) { count ->
                            SelectablePill(
                                label = count,
                                selected = selectedGuests == count,
                                onClick = { selectedGuests = count }
                            )
                        }
                    }

                    // Buffet preference
                    FormSectionLabel("Buffet / Dining Preference")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(RestaurantData.buffetPreferences) { pref ->
                            SelectablePill(
                                label = pref,
                                selected = selectedBuffet == pref,
                                onClick = { selectedBuffet = pref }
                            )
                        }
                    }

                    // Occasion
                    FormSectionLabel("Occasion (optional)")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(RestaurantData.occasionOptions) { occ ->
                            SelectablePill(
                                label = occ,
                                selected = selectedOccasion == occ,
                                onClick = { selectedOccasion = occ }
                            )
                        }
                    }

                    OutlinedTextField(
                        value = notes,
                        onValueChange = { notes = it },
                        label = { Text("Anything we should know? (optional)", color = TextMuted) },
                        placeholder = { Text("Fireplace corner, high chair, cake, veg-only table...", color = TextMuted) },
                        minLines = 3,
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Button(
                        onClick = {
                            if (guestName.isBlank()) {
                                Toast.makeText(context, "Please enter your name", Toast.LENGTH_SHORT).show()
                                return@Button
                            }
                            val saved = onSaveBooking(
                                guestName,
                                mobile,
                                selectedDate,
                                selectedTime,
                                selectedGuests,
                                selectedOccasion,
                                selectedBuffet,
                                notes
                            )
                            AndroidIntents.openWhatsApp(context, formatBookingWhatsAppMessage(saved))
                        },
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = WhatsAppGreen,
                            contentColor = Color.White
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                    ) {
                        Text("Send booking on WhatsApp", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    }

                    Text(
                        text = "Opens WhatsApp with the details filled in — nothing is sent until you tap send there.",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextMuted
                    )
                }
            }
        }

        // SAVED BOOKINGS HISTORY
        if (savedBookings.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Your Saved Bookings",
                    subtitle = "Saved locally on this device for quick reference or re-sending."
                )
            }
            items(savedBookings, key = { it.id }) { booking ->
                DarkCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(booking.guestName, color = TextPrimary, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                PillBadge(text = booking.guests)
                            }
                            IconButton(
                                onClick = { onDeleteBooking(booking.id) },
                                modifier = Modifier.size(30.dp)
                            ) {
                                Icon(Icons.Default.Delete, contentDescription = "Delete", tint = TextMuted, modifier = Modifier.size(18.dp))
                            }
                        }
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "${booking.date} · ${booking.time}",
                            color = EmberOrange,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp
                        )
                        Text(
                            text = "${booking.buffetPreference} · ${booking.occasion}",
                            color = TextSecondary,
                            fontSize = 12.sp
                        )
                        if (booking.notes.isNotBlank()) {
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("Notes: ${booking.notes}", color = TextMuted, fontSize = 12.sp)
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        OutlinedButton(
                            onClick = { AndroidIntents.openWhatsApp(context, formatBookingWhatsAppMessage(booking)) },
                            shape = RoundedCornerShape(50),
                            border = BorderStroke(1.dp, WhatsAppGreen),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = WhatsAppGreen),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                            modifier = Modifier.height(34.dp)
                        ) {
                            Text("Re-send on WhatsApp", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        item {
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "Open daily ${RestaurantData.DAILY_HOURS}\n${RestaurantData.SHORT_ADDRESS}",
                style = MaterialTheme.typography.bodySmall,
                color = TextMuted
            )
        }
    }
}

@Composable
private fun FormSectionLabel(text: String) {
    Text(
        text = text,
        color = TextPrimary,
        fontSize = 13.sp,
        fontWeight = FontWeight.SemiBold
    )
}

@Composable
private fun SelectablePill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    Surface(
        color = if (selected) EmberOrange else CardSurface,
        shape = RoundedCornerShape(50),
        border = BorderStroke(1.dp, if (selected) EmberOrange else CardBorder),
        modifier = Modifier.clickable(onClick = onClick)
    ) {
        Text(
            text = label,
            color = if (selected) Color.White else TextSecondary,
            fontSize = 12.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp)
        )
    }
}

private fun formatBookingWhatsAppMessage(booking: SavedBooking): String = buildString {
    appendLine("Hello Paradise - The Barbeque! I'd like to reserve a table:")
    appendLine()
    appendLine("• Name: ${booking.guestName}")
    if (booking.mobile.isNotBlank()) appendLine("• Mobile: ${booking.mobile}")
    appendLine("• Date: ${booking.date}")
    appendLine("• Time: ${booking.time}")
    appendLine("• Guests: ${booking.guests}")
    appendLine("• Dining: ${booking.buffetPreference}")
    appendLine("• Occasion: ${booking.occasion}")
    if (booking.notes.isNotBlank()) appendLine("• Notes: ${booking.notes}")
    appendLine()
    append("Please confirm availability. Thank you!")
}
