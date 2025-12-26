const logger = require('../utils/logger');

// Discord webhook notification
async function sendDiscordWebhook(webhookUrl, opportunity, skin) {
  try {
    const DiscordWebhook = require('discord-webhook-node');
    const hook = new DiscordWebhook.Webhook(webhookUrl);
    
    const directionText = opportunity.direction === 'buy_steam_sell_csfloat' 
      ? '🟢 Buy on Steam → Sell on CSFloat'
      : '🔵 Buy on CSFloat → Sell on Steam';
    
    const embed = new DiscordWebhook.MessageBuilder()
      .setTitle('💰 New Arbitrage Opportunity!')
      .setDescription(`**${skin.name}**`)
      .addField('Spread', `${opportunity.spread_percentage.toFixed(2)}%`, true)
      .addField('Profit Potential', `$${opportunity.profit_potential_usd.toFixed(2)}`, true)
      .addField('Direction', directionText, false)
      .addField('Steam Price', `$${opportunity.steam_price.toFixed(2)}`, true)
      .addField('CSFloat Price', `$${opportunity.csfloat_price.toFixed(2)}`, true)
      .addField('Steam Volume (24h)', opportunity.steam_volume_24h.toString(), true)
      .setColor(opportunity.spread_percentage > 15 ? '#00FF00' : '#FFA500')
      .setTimestamp();
    
    if (skin.image_url) {
      embed.setThumbnail(skin.image_url);
    }
    
    await hook.send(embed);
    logger.info(`Discord webhook sent for opportunity ${opportunity.id}`);
  } catch (error) {
    logger.error('Error sending Discord webhook:', error);
  }
}

// Email notification
async function sendEmailNotification(emailConfig, opportunity, skin) {
  try {
    const nodemailer = require('nodemailer');
    
    const transporter = nodemailer.createTransport({
      host: emailConfig.smtpHost,
      port: emailConfig.smtpPort || 587,
      secure: emailConfig.smtpPort === 465,
      auth: {
        user: emailConfig.smtpUser,
        pass: emailConfig.smtpPassword
      }
    });
    
    const directionText = opportunity.direction === 'buy_steam_sell_csfloat' 
      ? 'Buy on Steam → Sell on CSFloat'
      : 'Buy on CSFloat → Sell on Steam';
    
    const mailOptions = {
      from: emailConfig.from,
      to: emailConfig.to,
      subject: `💰 New CS2 Arbitrage Opportunity: ${skin.name}`,
      html: `
        <h2>New Arbitrage Opportunity Detected!</h2>
        <h3>${skin.name}</h3>
        <p><strong>Spread:</strong> ${opportunity.spread_percentage.toFixed(2)}%</p>
        <p><strong>Profit Potential:</strong> $${opportunity.profit_potential_usd.toFixed(2)}</p>
        <p><strong>Direction:</strong> ${directionText}</p>
        <p><strong>Steam Price:</strong> $${opportunity.steam_price.toFixed(2)}</p>
        <p><strong>CSFloat Price:</strong> $${opportunity.csfloat_price.toFixed(2)}</p>
        <p><strong>Steam Volume (24h):</strong> ${opportunity.steam_volume_24h}</p>
        <hr>
        <p><small>Detected at: ${opportunity.detected_at}</small></p>
      `
    };
    
    await transporter.sendMail(mailOptions);
    logger.info(`Email sent for opportunity ${opportunity.id}`);
  } catch (error) {
    logger.error('Error sending email:', error);
  }
}

// Check and send alerts for an opportunity
async function checkAndSendAlerts(opportunity) {
  try {
    const { Skin } = require('../models');
    const skin = await Skin.findByPk(opportunity.skin_id);
    
    if (!skin) {
      return;
    }
    
    // Get alert configuration from environment
    const discordWebhook = process.env.DISCORD_WEBHOOK_URL;
    const emailConfig = process.env.EMAIL_ENABLED === 'true' ? {
      smtpHost: process.env.SMTP_HOST,
      smtpPort: parseInt(process.env.SMTP_PORT),
      smtpUser: process.env.SMTP_USER,
      smtpPassword: process.env.SMTP_PASSWORD,
      from: process.env.EMAIL_FROM,
      to: process.env.EMAIL_TO
    } : null;
    
    // Check if opportunity meets alert thresholds
    const minSpreadForAlert = parseFloat(process.env.ALERT_MIN_SPREAD || '10');
    const minProfitForAlert = parseFloat(process.env.ALERT_MIN_PROFIT || '5');
    
    if (opportunity.spread_percentage >= minSpreadForAlert && 
        opportunity.profit_potential_usd >= minProfitForAlert) {
      
      // Send Discord webhook if configured
      if (discordWebhook) {
        await sendDiscordWebhook(discordWebhook, opportunity, skin);
      }
      
      // Send email if configured
      if (emailConfig) {
        await sendEmailNotification(emailConfig, opportunity, skin);
      }
    }
  } catch (error) {
    logger.error('Error checking alerts:', error);
  }
}

module.exports = {
  checkAndSendAlerts,
  sendDiscordWebhook,
  sendEmailNotification
};

