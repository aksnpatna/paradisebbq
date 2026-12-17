package com.paradisethebarbeque.app.util

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import com.paradisethebarbeque.app.data.RestaurantData

object AndroidIntents {

    fun dialPhone(context: Context, phone: String = RestaurantData.PHONE_RAW) {
        val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone"))
        safeStartActivity(context, intent, "Unable to open phone dialer")
    }

    fun openDirections(context: Context) {
        val encodedQuery = Uri.encode(RestaurantData.MAP_QUERY)
        val geoUri = Uri.parse("geo:0,0?q=$encodedQuery")
        val mapIntent = Intent(Intent.ACTION_VIEW, geoUri).apply {
            setPackage("com.google.android.apps.maps")
        }
        if (mapIntent.resolveActivity(context.packageManager) != null) {
            context.startActivity(mapIntent)
        } else {
            val webUri = Uri.parse("https://www.google.com/maps/search/?api=1&query=$encodedQuery")
            safeStartActivity(context, Intent(Intent.ACTION_VIEW, webUri), "Unable to open maps")
        }
    }

    fun openWhatsApp(context: Context, message: String) {
        val encodedMsg = Uri.encode(message)
        val uri = Uri.parse("https://wa.me/${RestaurantData.WHATSAPP_NUMBER}?text=$encodedMsg")
        safeStartActivity(context, Intent(Intent.ACTION_VIEW, uri), "Unable to open WhatsApp")
    }

    fun openUrl(context: Context, url: String) {
        safeStartActivity(context, Intent(Intent.ACTION_VIEW, Uri.parse(url)), "Unable to open link")
    }

    fun shareRestaurant(context: Context) {
        val shareText = buildString {
            appendLine(RestaurantData.NAME)
            appendLine("Rated ${RestaurantData.RATING}★ (${RestaurantData.REVIEW_COUNT} Google reviews)")
            appendLine(RestaurantData.SERVICE_OPTIONS)
            appendLine("Address: ${RestaurantData.ADDRESS}")
            appendLine("Phone: ${RestaurantData.PHONE_DISPLAY}")
            appendLine("Website: ${RestaurantData.WEBSITE_URL}")
        }
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, RestaurantData.NAME)
            putExtra(Intent.EXTRA_TEXT, shareText)
        }
        safeStartActivity(
            context,
            Intent.createChooser(intent, "Share ${RestaurantData.NAME}"),
            "Unable to share"
        )
    }

    private fun safeStartActivity(context: Context, intent: Intent, fallbackError: String) {
        runCatching {
            context.startActivity(intent)
        }.onFailure {
            Toast.makeText(context, fallbackError, Toast.LENGTH_SHORT).show()
        }
    }
}
