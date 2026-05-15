const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
} = require("discord.js");

/* ================= CONFIG ================= */

const TOKEN = "MTUwMzAyODE2ODg0MjI4NTEyNw.GdeKx5.8KEoAvUtXl8RnG-0LF5xw1r8S3_vnbVHHV1884";
const MAIN_CHANNEL_ID = "1504926092308512768";
const LOG_CHANNEL_ID = "1504930898099961906";

const OWNER_ID = "644073207351214119";
const OWNER_2 = "1284996515483619379";

/* ================= CLIENT ================= */

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

/* ================= STORAGE ================= */

const sessions = new Map();

/* ================= READY ================= */

client.once("ready", async () => {
  console.log(`🚀 VISIO V8 ONLINE: ${client.user.tag}`);

  const channel = await client.channels.fetch(MAIN_CHANNEL_ID);

  const embed = new EmbedBuilder()
    .setTitle("VISIO CODED SCRIPTS")
    .setDescription(
      "Press the button below to get started and buy your dream script now!"
    )
    .setColor("Red");

  const menu = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("start_order")
      .setPlaceholder("Choose product type")
      .addOptions(
        { label: "Script", value: "script" },
        { label: "Scenepack", value: "scenepack" },
        { label: "Premade Edit", value: "edit" }
      )
  );

  channel.send({ embeds: [embed], components: [menu] });
});

/* ================= TICKET CREATE ================= */

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isStringSelectMenu()) return;

  if (interaction.customId === "start_order") {
    const type = interaction.values[0];

    const channel = await interaction.guild.channels.create({
      name: `order-${interaction.user.username}`,
      type: 0,
      permissionOverwrites: [
        {
          id: interaction.guild.id,
          deny: [PermissionsBitField.Flags.ViewChannel],
        },
        {
          id: interaction.user.id,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
          ],
        },
      ],
    });

    sessions.set(channel.id, {
      user: interaction.user.id,
      step: 1,
      type,
      data: {},
    });

    channel.send(
      `🛒 **Order started: ${type}**\n\n1. What do you wanna buy?\n*example: transitions script, glitch pack*`
    );

    interaction.reply({ content: "Ticket created!", ephemeral: true });
  }
});

/* ================= CHAT FLOW ================= */

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  const session = sessions.get(message.channel.id);
  if (!session) return;
  if (message.author.id !== session.user) return;

  /* STEP 1 */
  if (session.step === 1) {
    session.data.item = message.content;
    session.step = 2;

    return message.reply(
      "2. What variation do you want?\n*example: phonk, cinematic, glitch style*"
    );
  }

  /* STEP 2 */
  if (session.step === 2) {
    session.data.style = message.content;
    session.step = 3;

    return message.reply(
      "3. What is your offer?\n*example: 20$, 50$, 100$*"
    );
  }

  /* STEP 3 */
  if (session.step === 3) {
    session.data.offer = message.content;
    session.step = 4;

    return message.reply(
      "4. What is your payment method?\n*example: PayPal, Card, Crypto*"
    );
  }

  /* STEP 4 → FINISH */
  if (session.step === 4) {
    session.data.payment = message.content;

    const summary = new EmbedBuilder()
      .setTitle("📦 NEW ORDER")
      .setColor("Orange")
      .setDescription(
        `User: <@${session.user}>\n` +
        `Type: ${session.type}\n` +
        `Item: ${session.data.item}\n` +
        `Style: ${session.data.style}\n` +
        `Offer: ${session.data.offer}\n` +
        `Payment: ${session.data.payment}`
      );

    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`approve_${message.channel.id}`)
        .setLabel("APPROVE")
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId(`deny_${message.channel.id}`)
        .setLabel("DENY")
        .setStyle(ButtonStyle.Danger)
    );

    const logChannel = await message.guild.channels.fetch(LOG_CHANNEL_ID);
    const logMsg = await logChannel.send({
      content: `<@${OWNER_ID}> <@${OWNER_2}>`,
      embeds: [summary],
      components: [buttons],
    });

    session.logMessageId = logMsg.id;

    sessions.delete(message.channel.id);

    return message.reply(
      "✅ Instructions complete, staff will be with you shortly."
    );
  }
});

/* ================= BUTTON ACTIONS ================= */

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  const [action, channelId] = interaction.customId.split("_");

  if (interaction.user.id !== OWNER_ID) {
    return interaction.reply({
      content: "Only owner can use this.",
      ephemeral: true,
    });
  }

  const channel = await interaction.guild.channels.fetch(channelId);

  /* APPROVE */
  if (action === "approve") {
    await channel.send(
      `✅ **Purchase approved by Visio**\n<@${sessions.get(channelId)?.user}>`
    );

    await interaction.reply({ content: "Approved", ephemeral: true });

    setTimeout(() => channel.delete().catch(() => {}), 5000);
  }

  /* DENY */
  if (action === "deny") {
    await channel.send("❌ Order denied by Visio. Closing ticket...");

    await interaction.reply({ content: "Denied", ephemeral: true });

    setTimeout(() => channel.delete().catch(() => {}), 3000);
  }
});

/* ================= LOGIN ================= */

client.login(TOKEN);